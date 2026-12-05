// ---- builder 2D view (same hillshade/contour renderer as the source window) ----
let viewMode='3d',wmMip=null,mode='orbit',bdrag=null,bpan=null,bpiece=null;
const v2={cx:WORLD/2,cy:WORLD/2,mpd:WORLD/700,fit:0};
const bCv=document.createElement('canvas'),bOv=document.createElement('canvas');
[bCv,bOv].forEach(c=>{c.style.cssText='position:absolute;left:0;top:0;display:none';bldBox.insertBefore(c,$('bldInfo'))});
const bctx=bCv.getContext('2d'),boctx=bOv.getContext('2d');
let bImg=null,bU32=null,h2buf=null,bOvl=null;
function fit2D(){const m=Math.min(bCv.width,bCv.height);if(!m)return;v2.cx=v2.cy=WORLD/2;v2.fit=WORLD/(m*.96);v2.mpd=v2.fit}
function ensureMip(){if(wmMip&&mipVer===layerVer)return;if(!wmMip)wmMip=new Float32Array(1024*1024);
 for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){let s=0;for(let dy=0;dy<4;dy++){const r=(y*4+dy)*N+x*4;s+=WM[r]+WM[r+1]+WM[r+2]+WM[r+3]}wmMip[y*1024+x]=s/16}
 mipVer=layerVer}
const selTint=g=>Math.min(.6,.25+Math.abs(g)/200*.35);
function draw2D(){
 const W=bCv.width,H=bCv.height;if(!W||!H)return;
 if(!bImg||bImg.width!==W||bImg.height!==H){bImg=bctx.createImageData(W,H);bU32=new Uint32Array(bImg.data.buffer);h2buf=new Float32Array((W+1)*(H+1));bOvl=new Float32Array(W*H)}
 ensureMip();
 const mpd=v2.mpd,x0=v2.cx-W/2*mpd,y0=v2.cy-H/2*mpd,W1=W+1,L=activeObjs(Math.max(mpd,MPP_H)),tint=$('tintObj').checked;
 for(let y=0;y<=H;y++){const wy=y0+y*mpd;for(let x=0;x<=W;x++){const wx=x0+x*mpd;let h;
  if(wx<0||wy<0||wx>=WORLD||wy>=WORLD)h=NaN;
  else{
   if(mpd<7&&wx>=OFF&&wx<OFF+PLAY&&wy>=OFF&&wy<OFF+PLAY)h=HM[Math.floor((wy-OFF)/MPP_H)*N+Math.floor((wx-OFF)/MPP_H)];
   else if(mpd<28)h=WM[Math.floor(wy/MPP_W)*N+Math.floor(wx/MPP_W)];
   else h=wmMip[Math.floor(wy/56)*1024+Math.floor(wx/56)];
   if(L.n){h=objApply(L,wx,wy,h);if(x<W&&y<H)bOvl[y*W+x]=(_gs>1||_gs<-1)?selTint(_gs):(tint&&(_go>1||_go<-1))?-.18:0}
   else if(x<W&&y<H)bOvl[y*W+x]=0}
  h2buf[y*W1+x]=h}}
 shadeInto(bU32,h2buf,bOvl,W,H,mpd,0,Math.max(+$('cmax').value||2500,1),+$('bcint').value,null);
 bctx.putImageData(bImg,0,0);drawB2Ov()}
function w2s(wx,wy){return{x:(wx-v2.cx)/v2.mpd+bOv.width/2,y:(wy-v2.cy)/v2.mpd+bOv.height/2}}
function drawB2Ov(){
 const W=bOv.width,H=bOv.height;boctx.clearRect(0,0,W,H);
 const a=w2s(0,0),b=w2s(WORLD,WORLD),c=w2s(OFF,OFF),d=w2s(OFF+PLAY,OFF+PLAY);
 boctx.fillStyle='rgba(8,18,40,.30)';boctx.beginPath();boctx.rect(a.x,a.y,b.x-a.x,b.y-a.y);boctx.rect(c.x,c.y,d.x-c.x,d.y-c.y);boctx.fill('evenodd');
 boctx.strokeStyle='#ff9020';boctx.lineWidth=2;boctx.setLineDash([9,5]);boctx.strokeRect(c.x,c.y,d.x-c.x,d.y-c.y);boctx.setLineDash([]);
 boctx.font='12px system-ui';boctx.fillStyle='#ffa030';boctx.fillText('playable area 14.336 km',c.x+6,c.y+16);
 boctx.fillStyle='#cde';boctx.fillText('world map 57.344 km',a.x+6,a.y+16);
 // object footprints + names
 for(const o of objs){if(!o.visible)continue;if(o.isRef){const q=w2s(o.P.x,o.P.y);drawBridgePlan(boctx,q.x,q.y,1/v2.mpd,o.P.rot,o.P.scale,selSet.has(o.id),o.name,REFDEFS[o.ref]);continue}const P=o.P,pc=o.piece,hw=pc.w*pc.mpp*P.scale/2,hh=pc.h*pc.mpp*P.scale/2,cs=Math.cos(P.rot),sn=Math.sin(P.rot),sel=selSet.has(o.id);
  if(sel){boctx.beginPath();[[-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh]].forEach(([lx,ly],i)=>{const p=w2s(P.x+cs*lx-sn*ly,P.y+sn*lx+cs*ly);i?boctx.lineTo(p.x,p.y):boctx.moveTo(p.x,p.y)});
   boctx.closePath();boctx.setLineDash([5,4]);boctx.strokeStyle='#fff';boctx.lineWidth=1.5;boctx.stroke();boctx.setLineDash([])}
  const p=w2s(P.x,P.y);boctx.fillStyle=sel?'#fff':'rgba(235,245,255,.85)';boctx.shadowColor='#000';boctx.shadowBlur=4;boctx.fillText(o.name,p.x-boctx.measureText(o.name).width/2,p.y+4);boctx.shadowBlur=0}
 const target=110*v2.mpd,pw=10**Math.floor(Math.log10(target)),nice=[1,2,5,10].map(k=>k*pw).find(v=>v>=target*.7)||pw*10,len=nice/v2.mpd,bx=W-len-16,by=H-52;
 boctx.strokeStyle='#fff';boctx.lineWidth=3;boctx.beginPath();boctx.moveTo(bx,by);boctx.lineTo(bx+len,by);boctx.stroke();
 boctx.fillStyle='#fff';boctx.fillText(nice>=1000?(nice/1000)+' km':nice+' m',bx,by-6)}
function elevAt(wx,wy){const inside=wx>OFF&&wx<OFF+PLAY&&wy>OFF&&wy<OFF+PLAY;
 return{inside,h:objApply(activeObjs(MPP_H),wx,wy,inside?bl(HM,(wx-OFF)/MPP_H-.5,(wy-OFF)/MPP_H-.5):bl(WM,wx/MPP_W-.5,wy/MPP_W-.5))}}
function hoverMsg(wx,wy){if(wx<0||wy<0||wx>=WORLD||wy>=WORLD)return;const q=elevAt(wx,wy);
 say('bld',`x ${(wx/1000).toFixed(2)} km, y ${(wy/1000).toFixed(2)} km • ${q.h.toFixed(1)} m • ${q.inside?'inside playable area':'outside playable area (world map)'}`)}
const o2w=(e)=>({wx:v2.cx+(e.offsetX-bOv.width/2)*v2.mpd,wy:v2.cy+(e.offsetY-bOv.height/2)*v2.mpd});
bOv.addEventListener('contextmenu',e=>e.preventDefault());
let pendClick=null;
function grabItems(hit,shift){pendClick=(!shift&&selSet.has(hit.id)&&selSet.size>1)?{id:hit.id,moved:false}:null;if(shift){const was=selSet.has(hit.id);selectObj(hit.id,true);if(was)return null}else if(!selSet.has(hit.id))selectObj(hit.id);
 return selList().map(o=>({id:o.id,px:o.P.x,py:o.P.y}))}
function startRot(e,tgt){if(e.button!==2||mode!=='place')return false;const L=selList();if(!L.length)return false;tgt.setPointerCapture(e.pointerId);brot={sx:e.clientX,...rotItems(L)};return true}
function objScreenPts(o){const k=100/WORLD,u=upm(),pts=[],r=bldBox.getBoundingClientRect(),W=r.width,H=r.height,P=o.P;
 const add=(wx,wy,h)=>{if(viewMode==='2d'){const p=w2s(wx,wy);pts.push([p.x,p.y])}else{_pv.set(wx*k-50,h*u,wy*k-50).project(cam);if(_pv.z<1)pts.push([(_pv.x+1)/2*W,(1-_pv.y)/2*H])}};
 if(o.isRef){const d=REFDEFS[o.ref],c=Math.cos(P.rot),sn=Math.sin(P.rot),hl=d.len*P.scale/2,h=(o.level||0)+d.clear+d.deckT;for(const t of[-1,-.5,0,.5,1])add(P.x+c*hl*t,P.y+sn*hl*t,h)}
 else add(P.x,P.y,elevAt(P.x,P.y).h);return pts}
const mqEl=document.createElement('div');mqEl.style.cssText='position:absolute;display:none;pointer-events:none;z-index:6;border:1px dashed #7fe3ff;background:rgba(80,200,255,.14)';bldBox.appendChild(mqEl);
function mqDraw(){if(!mq){mqEl.style.display='none';return}Object.assign(mqEl.style,{display:'block',left:Math.min(mq.x0,mq.x1)+'px',top:Math.min(mq.y0,mq.y1)+'px',width:Math.abs(mq.x1-mq.x0)+'px',height:Math.abs(mq.y1-mq.y0)+'px'})}
function mqStart(e,tgt){tgt.setPointerCapture(e.pointerId);const r=bldBox.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;mq={x0:x,y0:y,x1:x,y1:y,add:e.shiftKey};mqDraw()}
function mqMove(e){if(!mq)return;const r=bldBox.getBoundingClientRect();mq.x1=e.clientX-r.left;mq.y1=e.clientY-r.top;mqDraw()}
function mqEnd(){if(!mq)return;const m=mq;mq=null;mqDraw();const xa=Math.min(m.x0,m.x1),xb=Math.max(m.x0,m.x1),ya=Math.min(m.y0,m.y1),yb=Math.max(m.y0,m.y1);
 if(xb-xa<4&&yb-ya<4){if(!m.add)selectObj(null);return}
 const ids=objs.filter(o=>o.visible&&objScreenPts(o).some(([x,y])=>x>=xa&&x<=xb&&y>=ya&&y<=yb)).map(o=>o.id);
 setSel([...new Set([...(m.add?selList().map(o=>o.id):[]),...ids])]);
 say('bld',ids.length?`${selSet.size} object${selSet.size===1?'':'s'} selected.`:'Nothing inside the box.')}
bOv.addEventListener('pointerdown',e=>{bOv.setPointerCapture(e.pointerId);
 if(startRot(e,bOv))return;
 if(e.button===0&&mode==='marquee'){mqStart(e,bOv);return}
 if(e.button===0&&mode==='place'){const{wx,wy}=o2w(e),hit=refAt(wx,wy,10*v2.mpd)||objAt(wx,wy);
  if(hit){const items=grabItems(hit,e.shiftKey);if(items)bpiece={sx:e.offsetX,sy:e.offsetY,items};return}else if(!e.shiftKey)selectObj(null)}
 bpan={sx:e.offsetX,sy:e.offsetY,cx:v2.cx,cy:v2.cy}});
bOv.addEventListener('pointermove',e=>{
 if(brot){touch();applyRot(brot.items,brot.px,brot.py,(e.clientX-brot.sx)*.01);syncProps();refreshB();return}
 if(mq){mqMove(e);return}
 if(bpiece){if(pendClick)pendClick.moved=true;touch();for(const it of bpiece.items){const o=objs.find(q=>q.id===it.id);if(o){o.P.x=it.px+(e.offsetX-bpiece.sx)*v2.mpd;o.P.y=it.py+(e.offsetY-bpiece.sy)*v2.mpd}}syncProps();refreshB();return}
 if(bpan){v2.cx=bpan.cx-(e.offsetX-bpan.sx)*v2.mpd;v2.cy=bpan.cy-(e.offsetY-bpan.sy)*v2.mpd;refreshB();return}
 const{wx,wy}=o2w(e);hoverMsg(wx,wy)});
addEventListener('pointerup',()=>{bpan=bpiece=null;bdrag=null;brot=null;mqEnd();if(pendClick){const pc=pendClick;pendClick=null;if(!pc.moved)selectObj(pc.id)}});
bOv.addEventListener('wheel',e=>{e.preventDefault();const{wx,wy}=o2w(e);
 v2.mpd=clamp(v2.mpd*Math.pow(1.002,e.deltaY),1,v2.fit*1.3);v2.cx=wx-(e.offsetX-bOv.width/2)*v2.mpd;v2.cy=wy-(e.offsetY-bOv.height/2)*v2.mpd;refreshB()},{passive:false});

function resizeB(){const w=bldBox.clientWidth,h=bldBox.clientHeight;if(!w||!h)return;ren.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();
 bCv.width=bOv.width=w;bCv.height=bOv.height=h;bImg=null;if(!v2.fit)fit2D();if(viewMode==='2d')refreshB()}
new ResizeObserver(resizeB).observe(bldBox);resizeB();
function bl(a,fx,fy){const x=clamp(fx,0,N-1.001),y=clamp(fy,0,N-1.001),i=x|0,j=y|0,tx=x-i,ty=y-j,k=j*N+i;
 return(a[k]*(1-tx)+a[k+1]*tx)*(1-ty)+(a[k+N]*(1-tx)+a[k+N+1]*tx)*ty}
const upm=()=>100/WORLD*(+$('ex').value/100);
let bPend=false;function refreshB(){if(bPend)return;bPend=true;requestAnimationFrame(()=>{bPend=false;viewMode==='3d'?drawB():draw2D()})}

function disposeGroup(g){for(const c of g.children.slice()){g.remove(c);if(c.geometry)c.geometry.dispose();if(c.material)c.material.dispose()}}
function buildRefs(u){
 disposeGroup(refGroup);const k=100/WORLD;
 for(const o of objs){if(!o.isRef||!o.visible)continue;const d=REFDEFS[o.ref],sel=selSet.has(o.id),g=new THREE.Group();
  const col=sel?0xff9a4a:0xff5a28,mat=new THREE.MeshLambertMaterial({color:col,emissive:sel?0x331a08:0x1a0802});
  const box=(w,h,dd,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,dd),mat);m.position.set(x,y,z);g.add(m)};
  const dTop=d.clear+d.deckT;
  box(d.len,d.deckT,d.deckW,0,d.clear+d.deckT/2,0);
  for(const sg of[-1,1])for(const lz of[-1,1])box(8,d.tower,8,sg*d.main/2,d.tower/2,lz*d.legX);
  for(const sg of[-1,1]){for(let i=0;i<9;i++)box(6,4,2*d.legX-8,sg*d.main/2,40+i*20,0);box(6,6,2*d.legX+8,sg*d.main/2,d.tower-3,0)}
  // cables, suspenders (lines)
  const pos=[],seg=(a,b)=>pos.push(a[0],a[1],a[2],b[0],b[1],b[2]);
  const mainY=x=>d.tower-d.sag*(1-(x/(d.main/2))**2),sideY=t=>d.tower+(dTop+.5-d.tower)*t-18*4*t*(1-t);
  for(const lz of[-1,1]){const z=lz*d.legX;let prev=null,N=48;
   for(let i=0;i<=N;i++){const x=-d.main/2+d.main*i/N,p=[x,mainY(x),z];if(prev)seg(prev,p);prev=p}
   for(const sg of[-1,1]){prev=[sg*d.main/2,d.tower,z];for(let i=1;i<=16;i++){const t=i/16,p=[sg*(d.main/2+d.side*t),sideY(t),z];seg(prev,p);prev=p}}
   for(let x=-d.main/2+60;x<d.main/2-1;x+=60)seg([x,mainY(x),z],[x,dTop,z]);
   for(const sg of[-1,1])for(let t=.12;t<1;t+=.12)seg([sg*(d.main/2+d.side*t),sideY(t),z],[sg*(d.main/2+d.side*t),dTop,z])}
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pos),3));
  g.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:sel?0xffffff:0xffd2b8})));
  // bright centre line on the deck + tower lines so it stays visible from far away
  const cl=new THREE.BufferGeometry();const cp=[-d.len/2,dTop+1,0,d.len/2,dTop+1,0];for(const sg of[-1,1])for(const lz of[-1,1])cp.push(sg*d.main/2,0,lz*d.legX,sg*d.main/2,d.tower+4,lz*d.legX);
  cl.setAttribute('position',new THREE.BufferAttribute(new Float32Array(cp),3));g.add(new THREE.LineSegments(cl,new THREE.LineBasicMaterial({color:0xffffff})));
  // horizontal metres -> scene units (Scale slider), vertical metres follow the terrain exaggeration so heights stay 1:1
  g.scale.set(k*o.P.scale,u,k*o.P.scale);g.position.set(o.P.x*k-50,(o.level||0)*u,o.P.y*k-50);g.rotation.y=-o.P.rot;refGroup.add(g)}}
// 3D picking: nearest bridge axis / tower in screen space
const _pv=new THREE.Vector3();
function refPick3D(e){const r=el.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,u=upm(),k=100/WORLD;let best=null,bd=16;
 for(let q=objs.length-1;q>=0;q--){const o=objs[q];if(!o.isRef||!o.visible)continue;const d=REFDEFS[o.ref],P=o.P,c=Math.cos(P.rot),s=Math.sin(P.rot),yDeck=((o.level||0)+d.clear+d.deckT)*u;
  const proj=(lx,ly,y)=>{const wx=P.x+c*lx*P.scale-s*ly*P.scale,wy=P.y+s*lx*P.scale+c*ly*P.scale;_pv.set(wx*k-50,y,wy*k-50).project(cam);return _pv.z>1?null:[(_pv.x+1)/2*r.width,(1-_pv.y)/2*r.height]};
  let prev=null;for(let i=0;i<=40;i++){const p=proj(-d.len/2+d.len*i/40,0,yDeck);if(p&&prev){const dd=segDist(mx,my,prev[0],prev[1],p[0],p[1]);if(dd<bd){bd=dd;best=o}}prev=p}
  for(const sg of[-1,1]){const a=proj(sg*d.main/2,0,((o.level||0)+0)*u),b=proj(sg*d.main/2,0,((o.level||0)+d.tower)*u);if(a&&b){const dd=segDist(mx,my,a[0],a[1],b[0],b[1]);if(dd<bd){bd=dd;best=o}}}}
 return best}
function drawB(){
 const LW=activeObjs(WORLD/(R-1)),LP=activeObjs(PLAY/(R-1)),tint=$('tintObj').checked,
  u=upm(),cmax=+$('cmax').value||2500,c=[0,0,0],pw=geoW.attributes.position.array,cw=geoW.attributes.color.array,pp=geoP.attributes.position.array,cp=geoP.attributes.color.array;
 const mix=(col,gs,go)=>{if(gs>1||gs<-1){const m=selTint(gs);col[0]+=(1-col[0])*m;col[1]+=(.55-col[1])*m;col[2]+=(.15-col[2])*m}
  else if(tint&&(go>1||go<-1)){col[0]+=(.45-col[0])*.17;col[1]+=(.7-col[1])*.17;col[2]+=(1-col[2])*.17}};
 const col=[0,0,0];
 for(let iy=0;iy<R;iy++)for(let ix=0;ix<R;ix++){const k=iy*R+ix,wx=ix/(R-1)*WORLD,wy=iy/(R-1)*WORLD;
  const hb0=bl(WM,wx/MPP_W-.5,wy/MPP_W-.5),h=LW.n?objApply(LW,wx,wy,hb0):(_gs=_go=0,hb0);Hw[k]=h;
  const inside=wx>OFF&&wx<OFF+PLAY&&wy>OFF&&wy<OFF+PLAY;
  pw[k*3+1]=h*u-(inside?.3:0);ramp(h/cmax,c);col[0]=c[0]*.72;col[1]=c[1]*.74;col[2]=c[2]*.8+.05;mix(col,_gs,_go);
  cw[k*3]=col[0];cw[k*3+1]=col[1];cw[k*3+2]=col[2]}
 for(let iy=0;iy<R;iy++)for(let ix=0;ix<R;ix++){const k=iy*R+ix,wx=OFF+ix/(R-1)*PLAY,wy=OFF+iy/(R-1)*PLAY;
  const hb0=bl(HM,ix/(R-1)*N-.5,iy/(R-1)*N-.5),h=LP.n?objApply(LP,wx,wy,hb0):(_gs=_go=0,hb0);Hp[k]=h;
  pp[k*3+1]=h*u;ramp(h/cmax,c);col[0]=c[0];col[1]=c[1];col[2]=c[2];mix(col,_gs,_go);
  cp[k*3]=col[0];cp[k*3+1]=col[1];cp[k*3+2]=col[2]}
 for(const g of[geoW,geoP]){g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true;g.computeVertexNormals()}
 const wp=wallGeo.attributes.position.array,lp=wallLine.geometry.attributes.position.array,H=3.2;
 for(let i=0;i<PER;i++){const s=Math.floor(i/(R-1)),t=i%(R-1);let ix,iy;
  if(s===0){ix=t;iy=0}else if(s===1){ix=R-1;iy=t}else if(s===2){ix=R-1-t;iy=R-1}else{ix=0;iy=R-1-t}
  const x=-12.5+ix/(R-1)*25,z=-12.5+iy/(R-1)*25,y=Hp[iy*R+ix]*u;
  wp[6*i]=x;wp[6*i+1]=y+H;wp[6*i+2]=z;wp[6*i+3]=x;wp[6*i+4]=y-.2;wp[6*i+5]=z;lp[3*i]=x;lp[3*i+1]=y+H;lp[3*i+2]=z}
 wallGeo.attributes.position.needsUpdate=true;wallLine.geometry.attributes.position.needsUpdate=true;
 wallGeo.computeBoundingSphere();wallLine.geometry.computeBoundingSphere();buildRefs(u)}
const keys=new Set();let overB=false,overS=false,kshift=false,lastT=performance.now();
bldBox.addEventListener('mouseenter',()=>{overB=true});bldBox.addEventListener('mouseleave',()=>{overB=false;keys.clear()});
srcBox.addEventListener('mouseenter',()=>{overS=true});srcBox.addEventListener('mouseleave',()=>{overS=false;keys.clear()});
addEventListener('keydown',e=>{kshift=e.shiftKey;if(e.ctrlKey||e.metaKey||e.altKey||/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;
 if((overB||overS)&&['KeyW','KeyA','KeyS','KeyD'].includes(e.code)){keys.add(e.code);e.preventDefault()}});
addEventListener('keyup',e=>{kshift=e.shiftKey;keys.delete(e.code)});addEventListener('blur',()=>keys.clear());
function moveKeys(dt){if(!keys.size)return;
 const fwd=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0),side=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0);if(!fwd&&!side)return;const boost=kshift?3:1;
 if(overS){if(S){const sp=600*boost*dt/view.zoom;view.cy=clamp(view.cy-fwd*sp,0,S.n);view.cx=clamp(view.cx+side*sp,0,S.n);redrawSrc()}return}
 if(viewMode==='3d'){const f=new THREE.Vector3().subVectors(ctl.target,cam.position);f.y=0;if(f.lengthSq()<1e-6)f.set(0,0,-1);f.normalize();
  const r=new THREE.Vector3(-f.z,0,f.x),sp=Math.max(8,cam.position.distanceTo(ctl.target)*.9)*boost*dt,d=f.multiplyScalar(fwd*sp).add(r.multiplyScalar(side*sp)),nt=ctl.target.clone().add(d);
  if(Math.abs(nt.x)>60||Math.abs(nt.z)>60)return;cam.position.add(d);ctl.target.copy(nt)}
 else{const sp=600*boost*dt*v2.mpd;v2.cy-=fwd*sp;v2.cx+=side*sp;v2.cx=clamp(v2.cx,0,WORLD);v2.cy=clamp(v2.cy,0,WORLD);refreshB()}}
(function loop(){requestAnimationFrame(loop);const now=performance.now(),dt=Math.min(.1,(now-lastT)/1000);lastT=now;moveKeys(dt);if(viewMode==='3d'){ctl.update();ren.render(scene,cam)}})();

