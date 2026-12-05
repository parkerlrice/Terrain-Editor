/* ===== reference objects (scale only, never exported) ===== */
const REFDEFS={ggb:{name:'Golden Gate Bridge',len:2737,main:1280,side:343,tower:227,clear:67,deckW:27.4,deckT:7.6,sag:144,legX:15.5}};
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;let t=l?((px-ax)*dx+(py-ay)*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(px-ax-t*dx,py-ay-t*dy)}
// plan view: (sx,sy) centre in pixels, ppm = pixels per metre, rot radians, sc = length/width scale
function drawBridgePlan(ctx,sx,sy,ppm,rot,sc,sel,name,d){
 const c=Math.cos(rot),s=Math.sin(rot),hl=d.len*sc*ppm/2,ht=d.main*sc*ppm/2,w=Math.max(3,d.deckW*sc*ppm),tw=Math.max(10,(d.deckW+14)*sc*ppm);
 const P=(lx,ly)=>[sx+c*lx-s*ly,sy+s*lx+c*ly];
 ctx.save();ctx.lineCap='butt';
 let a=P(-hl,0),b=P(hl,0);
 ctx.strokeStyle='rgba(0,0,0,.65)';ctx.lineWidth=w+3;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
 ctx.strokeStyle=sel?'#ff9a4a':'#ff5a28';ctx.lineWidth=w;ctx.stroke();
 for(const sg of[-1,1]){a=P(sg*ht,-tw/2);b=P(sg*ht,tw/2);ctx.strokeStyle='#000';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke()}
 if(sel){const hw=Math.max(w,tw*.5)/2+6;ctx.setLineDash([6,4]);ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.beginPath();
  [[-hl-6,-hw],[hl+6,-hw],[hl+6,hw],[-hl-6,hw]].forEach(([x,y],i)=>{const p=P(x,y);i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])});ctx.closePath();ctx.stroke();ctx.setLineDash([])}
 const lab=name+' • '+(d.len*sc/1000).toFixed(2)+' km',l0=P(0,-Math.max(w,tw*.5)/2-8);ctx.font='12px system-ui';ctx.textAlign='center';ctx.shadowColor='#000';ctx.shadowBlur=4;ctx.fillStyle='#fff';ctx.fillText(lab,l0[0],l0[1]);ctx.shadowBlur=0;ctx.textAlign='start';
 ctx.restore()}
let srcRefs=[],selSrcRef=null,refHover=false;
function shadeInto(u32,hbuf,ovl,W,H,mpd,lo,rng,ci,base){
 const W1=W+1,c=[0,0,0],EX=2.2,bgc=(255<<24)|(12<<16)|(15<<8)|12,showC=rng/ci<400,hasB=base!==null;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const h=hbuf[y*W1+x];
  if(h!==h){u32[y*W+x]=bgc;continue}
  const hr=hbuf[y*W1+x+1],hd=hbuf[(y+1)*W1+x],dzx=(hr===hr?hr-h:0)/mpd,dzy=(hd===hd?hd-h:0)/mpd;
  const dot=(0.5*EX*dzx+0.5*EX*dzy+0.7)/(Math.sqrt(EX*EX*dzx*dzx+EX*EX*dzy*dzy+1)*0.99);
  let sh=dot/0.707;sh=sh<.25?.25:sh>1.5?1.5:sh;
  ramp((h-lo)/rng,c);let r=c[0]*sh,g=c[1]*sh,b=c[2]*sh;
  if(showC){const c0=Math.floor(h/ci);if((hr===hr&&Math.floor(hr/ci)!==c0)||(hd===hd&&Math.floor(hd/ci)!==c0)){r*=.55;g*=.55;b*=.55}}
  if(hasB){const ab=h>=base;if((hr===hr&&(hr>=base)!==ab)||(hd===hd&&(hd>=base)!==ab)){r=1;g=.2;b=.15}}
  const mv=ovl?ovl[y*W+x]:0;
  if(mv>0){const a=.6*mv;r=r*(1-a)+1*a;g=g*(1-a)+.85*a;b=b*(1-a)+.2*a}
  else if(mv<0){const a=-mv;r=r*(1-a)+.45*a;g=g*(1-a)+.7*a;b=b*(1-a)+1*a}
  u32[y*W+x]=(255<<24)|((b>1?255:b*255)<<16)|((g>1?255:g*255)<<8)|(r>1?255:r*255)}}
let srcPending=false;function redrawSrc(){if(srcPending)return;srcPending=true;requestAnimationFrame(()=>{srcPending=false;drawSrc();drawOv()})}
function drawSrc(){
 const W=srcCv.width,H=srcCv.height;if(!W||!H)return;
 if(!S){sctx.clearRect(0,0,W,H);return}
 if(!imgData||imgData.width!==W||imgData.height!==H){imgData=sctx.createImageData(W,H);u32=new Uint32Array(imgData.data.buffer);hbuf=new Float32Array((W+1)*(H+1))}
 const spd=1/view.zoom,k=Math.min(S.lv.length-1,Math.max(0,Math.floor(Math.log2(Math.max(spd,1))))),L=S.lv[k],f=2**k,ln=L.n,ld=L.d,W1=W+1;
 const x0=view.cx-W/2*spd,y0=view.cy-H/2*spd;
 for(let y=0;y<=H;y++){const iy=Math.floor((y0+y*spd)/f);for(let x=0;x<=W;x++){const ix=Math.floor((x0+x*spd)/f);
  hbuf[y*W1+x]=(ix<0||iy<0||ix>=ln||iy>=ln)?NaN:ld[iy*ln+ix]}}
 const ci=+$('cint').value,base=+$('base').value,rng=Math.max(S.max-S.min,1),mpd=spd*S.mpp;
 if(!ovlS||ovlS.length!==W*H)ovlS=new Float32Array(W*H);
 for(let y=0;y<H;y++){const my=Math.floor((y0+y*spd)/S.n*MN);
  for(let x=0;x<W;x++){const mx=Math.floor((x0+x*spd)/S.n*MN);ovlS[y*W+x]=(my<0||mx<0||my>=MN||mx>=MN)?0:mask[my*MN+mx]}}
 shadeInto(u32,hbuf,ovlS,W,H,mpd,S.min,rng,ci,base);
 sctx.putImageData(imgData,0,0)}
function s2src(sx,sy){return{x:view.cx+(sx-srcCv.width/2)/view.zoom,y:view.cy+(sy-srcCv.height/2)/view.zoom}}
function src2s(x,y){return{x:(x-view.cx)*view.zoom+srcCv.width/2,y:(y-view.cy)*view.zoom+srcCv.height/2}}
function drawOv(){
 const W=srcOv.width,H=srcOv.height;octx.clearRect(0,0,W,H);if(!S)return;
 if(Math.abs(S.km-WORLD/1000)<.01){const a=src2s(S.n*.375,S.n*.375),b=src2s(S.n*.625,S.n*.625);
  octx.setLineDash([8,5]);octx.strokeStyle='#ffa030';octx.lineWidth=2;octx.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);octx.setLineDash([]);
  octx.fillStyle='#ffa030';octx.font='12px system-ui';octx.fillText('playable area (14.336 km)',a.x+6,a.y+15)}
 for(const r of srcRefs){const p=src2s(r.x,r.y);drawBridgePlan(octx,p.x,p.y,view.zoom/S.mpp,r.rot,1,r===selSrcRef,REFDEFS[r.type].name,REFDEFS[r.type])}
 if(lassoPts&&lassoPts.length){const sp=lassoPts.map(q=>src2s(q[0],q[1]));
  if(sp.length>=3){octx.beginPath();sp.forEach((q,i)=>i?octx.lineTo(q.x,q.y):octx.moveTo(q.x,q.y));octx.closePath();octx.fillStyle='rgba(255,220,60,.18)';octx.fill()}
  octx.beginPath();sp.forEach((q,i)=>i?octx.lineTo(q.x,q.y):octx.moveTo(q.x,q.y));octx.strokeStyle='#fff';octx.lineWidth=1.5;octx.stroke();
  if(mouse){const l=sp[sp.length-1];octx.setLineDash([5,4]);octx.beginPath();octx.moveTo(l.x,l.y);octx.lineTo(mouse.x,mouse.y);octx.stroke();octx.setLineDash([])}
  const nearFirst=mouse&&sp.length>=3&&Math.hypot(sp[0].x-mouse.x,sp[0].y-mouse.y)<=12;
  sp.forEach((q,i)=>{octx.beginPath();octx.arc(q.x,q.y,i===0?(nearFirst?9:6):4,0,7);octx.fillStyle=i===0?(nearFirst?'#5f9':'#ffa030'):'#fff';octx.fill();octx.strokeStyle='#000';octx.lineWidth=1.5;octx.stroke()})}
 if(mouse&&tool==='select'&&!spaceDown&&!refHover){octx.strokeStyle='#fff';octx.lineWidth=1;octx.beginPath();octx.arc(mouse.x,mouse.y,+$('brush').value,0,7);octx.stroke()}}
function srcElev(x,y){const xx=clamp(x-.5,0,S.n-1.001),yy=clamp(y-.5,0,S.n-1.001),i=xx|0,j=yy|0,fx=xx-i,fy=yy-j,n=S.n,d=S.d,k=j*n+i;
 return(d[k]*(1-fx)+d[k+1]*fx)*(1-fy)+(d[k+n]*(1-fx)+d[k+n+1]*fx)*fy}
function stamp(mx,my,mr,hard,erase){
 for(let y=Math.max(0,Math.floor(my-mr));y<=Math.min(MN-1,Math.ceil(my+mr));y++)for(let x=Math.max(0,Math.floor(mx-mr));x<=Math.min(MN-1,Math.ceil(mx+mr));x++){
  const d=Math.hypot(x+.5-mx,y+.5-my)/mr;if(d>=1)continue;
  const w=d<=hard?1:Math.pow(1-(d-hard)/(1-hard),1.5),k=y*MN+x;mask[k]=erase?mask[k]*(1-w):Math.max(mask[k],w)}}
let lassoPts=null;
function boxBlur(a,w,h,r){const o=new Float32Array(a.length),o2=new Float32Array(a.length),k=1/(2*r+1);
 for(let y=0;y<h;y++){let s=0;const row=y*w;for(let x=-r;x<=r;x++)s+=a[row+Math.min(w-1,Math.max(0,x))];for(let x=0;x<w;x++){o[row+x]=s*k;s+=a[row+Math.min(w-1,x+r+1)]-a[row+Math.max(0,x-r)]}}
 for(let x=0;x<w;x++){let s=0;for(let y=-r;y<=r;y++)s+=o[Math.min(h-1,Math.max(0,y))*w+x];for(let y=0;y<h;y++){o2[y*w+x]=s*k;s+=o[Math.min(h-1,y+r+1)*w+x]-o[Math.max(0,y-r)*w+x]}}
 return o2}
function fillPoly(pts,erase,blur){
 let minx=1e9,maxx=-1e9,miny=1e9,maxy=-1e9;for(const q of pts){if(q[0]<minx)minx=q[0];if(q[0]>maxx)maxx=q[0];if(q[1]<miny)miny=q[1];if(q[1]>maxy)maxy=q[1]}
 const r=Math.round(blur),pad=r*2+2,x0=Math.max(0,Math.floor(minx)-pad),x1=Math.min(MN-1,Math.ceil(maxx)+pad),y0=Math.max(0,Math.floor(miny)-pad),y1=Math.min(MN-1,Math.ceil(maxy)+pad);
 if(x1<x0||y1<y0)return;const w=x1-x0+1,h=y1-y0+1;let t=new Float32Array(w*h);
 for(let y=y0;y<=y1;y++){const yy=y+.5,xs=[];
  for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if((a[1]<=yy&&b[1]>yy)||(b[1]<=yy&&a[1]>yy))xs.push(a[0]+(yy-a[1])/(b[1]-a[1])*(b[0]-a[0]))}
  xs.sort((a,b)=>a-b);for(let k=0;k+1<xs.length;k+=2){const xa=Math.max(x0,Math.ceil(xs[k]-.5)),xb=Math.min(x1,Math.floor(xs[k+1]-.5));for(let x=xa;x<=xb;x++)t[(y-y0)*w+(x-x0)]=1}}
 if(r>=1){t=boxBlur(t,w,h,r);t=boxBlur(t,w,h,r);for(let i=0;i<t.length;i++)t[i]=Math.min(1,t[i]*1.15)}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=t[y*w+x];if(v<=0)continue;const k=(y+y0)*MN+x+x0;mask[k]=erase?mask[k]*(1-v):Math.max(mask[k],v)}}
function finishLasso(erase){const pts=lassoPts;lassoPts=null;   // points are in source-pixel coordinates
 if(pts&&pts.length>=3&&S){const m=pts.map(q=>[q[0]/S.n*MN,q[1]/S.n*MN]);fillPoly(m,erase,$('hard').value/100*18/view.zoom/S.n*MN)}
 redrawSrc()}
function lassoClick(e){const p=s2src(e.offsetX,e.offsetY);
 if(lassoPts&&lassoPts.length>=3){const f=src2s(lassoPts[0][0],lassoPts[0][1]);if(Math.hypot(f.x-e.offsetX,f.y-e.offsetY)<=12){finishLasso(e.shiftKey);return}}
 (lassoPts=lassoPts||[]).push([p.x,p.y]);drawOv();
 say('src',lassoPts.length<3?`Lasso: ${lassoPts.length} point${lassoPts.length>1?'s':''}. Keep clicking around the area.`:`Lasso: ${lassoPts.length} points. Click the first (orange) marker or press Enter to close. Backspace removes the last point, Esc cancels.`)}
let last=null;
function paintAt(e,first){const r=+$('brush').value,hard=Math.min(.95,1-$('hard').value/100),p={x:e.offsetX,y:e.offsetY},erase=e.shiftKey;
 const mr=Math.max(1.5,r/view.zoom/S.n*MN);
 const a=first||!last?p:last,dx=p.x-a.x,dy=p.y-a.y,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/Math.max(2,r*.3)));
 for(let i=1;i<=steps;i++){const q=s2src(a.x+dx*i/steps,a.y+dy*i/steps);stamp(q.x/S.n*MN,q.y/S.n*MN,mr,hard,erase)}
 last=p;redrawSrc()}
let drag=null;

function srcRefHit(e){if(!S||!srcRefs.length)return null;const ppm=view.zoom/S.mpp;
 for(let k=srcRefs.length-1;k>=0;k--){const r=srcRefs[k],d=REFDEFS[r.type],p=src2s(r.x,r.y),c=Math.cos(r.rot),sn=Math.sin(r.rot),hl=d.len*ppm/2;
  if(segDist(e.offsetX,e.offsetY,p.x-c*hl,p.y-sn*hl,p.x+c*hl,p.y+sn*hl)<=Math.max(10,d.deckW*ppm/2+4))return r}return null}
const toolCursor=()=>tool==='pan'?'grab':(tool==='pick'||tool==='lasso')?'crosshair':'none';
$('addS').onchange=e=>{const v=e.target.value;e.target.value='';if(!v)return;
 if(v==='clear'){srcRefs=[];selSrcRef=null;refHover=false;srcOv.style.cursor=toolCursor();drawOv();say('src','Reference objects removed.');return}
 if(!S){say('src','Open a PNG first, then add a reference object.',true);return}
 const d=REFDEFS[v],r={type:v,x:view.cx,y:view.cy,rot:0};srcRefs.push(r);selSrcRef=r;drawOv();
 say('src',`${d.name} added at its real size (${d.len.toLocaleString()} m long). Drag it to move, Shift + scroll to rotate, Delete removes it. It is never exported.`)};
addEventListener('keydown',e=>{if(!overS||!selSrcRef||lassoPts||/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;
 if(e.key==='Delete'||e.key==='Backspace'){srcRefs=srcRefs.filter(r=>r!==selSrcRef);selSrcRef=null;refHover=false;srcOv.style.cursor=toolCursor();drawOv();e.preventDefault()}});
srcOv.addEventListener('contextmenu',e=>e.preventDefault());
srcOv.addEventListener('pointerdown',e=>{if(!S)return;srcOv.setPointerCapture(e.pointerId);
 if(e.button===0&&!spaceDown&&tool!=='pan'&&tool!=='pick'&&!lassoPts){const h=srcRefHit(e);if(h){selSrcRef=h;drag={t:'ref',r:h,mx:e.offsetX,my:e.offsetY,x:h.x,y:h.y};drawOv();return}else if(selSrcRef){selSrcRef=null;drawOv()}}
 const pan=e.button===1||e.button===2||spaceDown||tool==='pan';
 if(pan){drag={t:'pan',x:e.offsetX,y:e.offsetY,cx:view.cx,cy:view.cy}}
 else if(tool==='select'){drag={t:'paint'};last=null;paintAt(e,true)}
 else if(tool==='lasso'&&e.button===0){lassoClick(e)}
 else if(tool==='pick'){const p=s2src(e.offsetX,e.offsetY);if(p.x>=0&&p.y>=0&&p.x<S.n&&p.y<S.n){$('base').value=Math.round(srcElev(p.x,p.y)*10)/10;redrawSrc()}}});
srcOv.addEventListener('pointermove',e=>{mouse={x:e.offsetX,y:e.offsetY};
 if(drag&&drag.t==='ref'){drag.r.x=drag.x+(e.offsetX-drag.mx)/view.zoom;drag.r.y=drag.y+(e.offsetY-drag.my)/view.zoom;drawOv();return}
 if(!drag){const h=!spaceDown&&tool!=='pan'&&tool!=='pick'&&!lassoPts&&!!srcRefHit(e);if(h!==refHover){refHover=h;srcOv.style.cursor=h?'move':toolCursor()}}
 if(drag&&drag.t==='pan'){view.cx=drag.cx-(e.offsetX-drag.x)/view.zoom;view.cy=drag.cy-(e.offsetY-drag.y)/view.zoom;redrawSrc()}
 else if(drag&&drag.t==='paint')paintAt(e,false);
 else drawOv();
 if(S&&!drag){const p=s2src(e.offsetX,e.offsetY);if(p.x>=0&&p.y>=0&&p.x<S.n&&p.y<S.n){const h=srcElev(p.x,p.y),b=+$('base').value;
  say('src',`${S.name} • x ${(p.x*S.mpp/1000).toFixed(2)} km, y ${(p.y*S.mpp/1000).toFixed(2)} km • ${h.toFixed(1)} m (${(h-b>=0?'+':'')}${(h-b).toFixed(1)} m vs base)`)}}});
srcOv.addEventListener('pointerleave',()=>{mouse=null;drawOv()});
addEventListener('pointerup',()=>{drag=null;last=null});
srcOv.addEventListener('wheel',e=>{if(!S)return;e.preventDefault();
 if(e.shiftKey&&selSrcRef){selSrcRef.rot+=((e.deltaY||e.deltaX)>0?1:-1)*Math.PI/60;drawOv();return}
 const before=s2src(e.offsetX,e.offsetY),z=clamp(view.zoom*Math.pow(1.002,-e.deltaY),view.fit*.5,24);view.zoom=z;
 const after=s2src(e.offsetX,e.offsetY);view.cx+=before.x-after.x;view.cy+=before.y-after.y;redrawSrc()},{passive:false});
addEventListener('keydown',e=>{if(e.code==='Space'&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)){spaceDown=true;e.preventDefault()}});
addEventListener('keyup',e=>{if(e.code==='Space')spaceDown=false});
srcOv.addEventListener('dblclick',e=>{if(tool==='lasso'&&lassoPts&&lassoPts.length>=4){lassoPts.pop();finishLasso(e.shiftKey)}});
addEventListener('keydown',e=>{if(!lassoPts||/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;
 if(e.key==='Escape'){lassoPts=null;drawOv();say('src','Lasso cancelled.')}
 else if(e.key==='Enter'){if(lassoPts.length>=3)finishLasso(e.shiftKey);e.preventDefault()}
 else if(e.key==='Backspace'||e.key==='Delete'){lassoPts.pop();if(!lassoPts.length)lassoPts=null;drawOv();e.preventDefault()}});
function setTool(t){tool=t;if(t!=='lasso')lassoPts=null;[['select','tSel'],['lasso','tLasso'],['pick','tPick'],['pan','tPan']].forEach(([k,id])=>$(id).classList.toggle('on',k===t));srcOv.style.cursor=t==='pan'?'grab':(t==='pick'||t==='lasso')?'crosshair':'none';drawOv()}
$('tSel').onclick=()=>setTool('select');$('tLasso').onclick=()=>setTool('lasso');$('tPick').onclick=()=>setTool('pick');$('tPan').onclick=()=>setTool('pan');setTool('select');
$('clearSel').onclick=()=>{mask.fill(0);redrawSrc()};
['cint','base'].forEach(i=>$(i).oninput=redrawSrc);
$('extent').onchange=()=>{applyExtent();drawOv()};$('customKm').oninput=()=>{applyExtent()};
$('brush').oninput=drawOv;
$('fSrc').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 say('src','Reading '+f.name+'…');await tick();
 try{const img=await decodePNG(await f.arrayBuffer()),{f:fr,warn}=pngToFraction(img);let n=Math.max(img.w,img.h),a=fr,w2='';
  if(img.w!==img.h){a=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++)a[y*n+x]=fr[Math.floor(y*img.h/n)*img.w+Math.floor(x*img.w/n)];w2='Not square - stretched. '}
  const sc=+$('sScale').value||4096;for(let i=0;i<a.length;i++)a[i]*=sc;
  setSource(a,n,f.name,warn+w2)}catch(err){say('src','Could not read that PNG: '+err.message,true)}};
$('autoBase').onclick=()=>{if(!S)return;const B=2048,hist=new Uint32Array(B),rng=Math.max(S.max-S.min,1e-6);let tot=0;
 for(let y=0;y<MN;y++)for(let x=0;x<MN;x++)if(mask[y*MN+x]>.5){const h=S.d[Math.floor((y+.5)/MN*S.n)*S.n+Math.floor((x+.5)/MN*S.n)];hist[Math.min(B-1,Math.floor((h-S.min)/rng*B))]++;tot++}
 if(!tot){say('src','Paint a selection first, or use Pick base.',true);return}
 let acc=0,b=0;for(;b<B;b++){acc+=hist[b];if(acc>=tot*.15)break}
 $('base').value=Math.round((S.min+b/B*rng)*10)/10;redrawSrc()};

