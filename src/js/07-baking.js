/* =====================================================================
   PIECE SAMPLING / BAKING (objects are merged into the two layers at export)
   ===================================================================== */
let _gs=0,_go=0,_w=0;
function makeSampler(pc,P,mppT,needW){
 const c=Math.cos(P.rot),s=Math.sin(P.rot);let k=0;
 while(k<pc.lv.length-1&&pc.mpp*(2**(k+1))*P.scale<=mppT)k++;
 const L=pc.lv[k],lw=L.w,lh=L.h,ld=L.d,lm=(needW&&L.m)?L.m:null,wref=pc.peak*.1+1,inv=1/(pc.mpp*(2**k)*P.scale),cxk=pc.w/(2**k)/2,cyk=pc.h/(2**k)/2,hs=P.hs,px=P.x,py=P.y;
 return(wx,wy)=>{const dx=wx-px,dy=wy-py,fx=(c*dx+s*dy)*inv+cxk-.5,fy=(-s*dx+c*dy)*inv+cyk-.5;
  if(fx<-1||fy<-1||fx>=lw||fy>=lh){_w=0;return 0}
  const i=Math.floor(fx),j=Math.floor(fy),tx=fx-i,ty=fy-j,i1=i+1,j1=j+1,w00=(1-tx)*(1-ty),w10=tx*(1-ty),w01=(1-tx)*ty,w11=tx*ty,
   n00=i>=0&&j>=0&&i<lw&&j<lh,n10=i1>=0&&j>=0&&i1<lw&&j<lh,n01=i>=0&&j1>=0&&i<lw&&j1<lh,n11=i1>=0&&j1>=0&&i1<lw&&j1<lh;
  const rr=(n00?ld[j*lw+i]*w00:0)+(n10?ld[j*lw+i1]*w10:0)+(n01?ld[j1*lw+i]*w01:0)+(n11?ld[j1*lw+i1]*w11:0);
  if(needW)_w=lm?((n00?lm[j*lw+i]*w00:0)+(n10?lm[j*lw+i1]*w10:0)+(n01?lm[j1*lw+i]*w01:0)+(n11?lm[j1*lw+i1]*w11:0)):Math.min(1,Math.abs(rr)/wref);
  return rr*hs}}
function pieceBounds(pc,P,off,mppL,limit){
 const R=.5*Math.hypot(pc.w,pc.h)*pc.mpp*P.scale+2*mppL,
  i0=Math.max(0,Math.floor((P.x-R-off)/mppL)),i1=Math.min(limit-1,Math.ceil((P.x+R-off)/mppL)),
  j0=Math.max(0,Math.floor((P.y-R-off)/mppL)),j1=Math.min(limit-1,Math.ceil((P.y+R-off)/mppL));
 return(i1<i0||j1<j0)?null:{i0,i1,j0,j1}}
function addPiece(layer,off,mppL,pc,P,b,skipInner){
 const smp=makeSampler(pc,P,mppL);
 for(let j=b.j0;j<=b.j1;j++){const wy=off+(j+.5)*mppL,inJ=j>=PX0&&j<PX0+PXN;
  for(let i=b.i0;i<=b.i1;i++){if(skipInner&&inJ&&i>=PX0&&i<PX0+PXN)continue;
   const v=smp(off+(i+.5)*mppL,wy);if(v!==0)layer[j*N+i]+=v}}}
function maxPiece(layer,off,mppL,pc,P,b,skipInner,level){
 const smp=makeSampler(pc,P,mppL,true);
 for(let j=b.j0;j<=b.j1;j++){const wy=off+(j+.5)*mppL,inJ=j>=PX0&&j<PX0+PXN;
  for(let i=b.i0;i<=b.i1;i++){if(skipInner&&inJ&&i>=PX0&&i<PX0+PXN)continue;
   const v=smp(off+(i+.5)*mppL,wy);if(_w>0){const k=j*N+i,T=layer[k],S=level+v;if(S>T)layer[k]=T+_w*(S-T)}}}}
function syncWM(b,hm,wm){hm=hm||HM;wm=wm||WM; // world-map pixels inside the playable box = 4x4 block average of the heightmap
 const i0=Math.max(PX0,b.i0),i1=Math.min(PX0+PXN-1,b.i1),j0=Math.max(PX0,b.j0),j1=Math.min(PX0+PXN-1,b.j1);if(i1<i0||j1<j0)return;
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const a=(i-PX0)*4,bb=(j-PX0)*4;let s=0;
  for(let dy=0;dy<4;dy++){const r=(bb+dy)*N+a;s+=hm[r]+hm[r+1]+hm[r+2]+hm[r+3]}wm[j*N+i]=s/16}}
const FULLPLAY={i0:PX0,i1:PX0+PXN-1,j0:PX0,j1:PX0+PXN-1};
function ringBounds(Wp){return{i0:Math.max(0,PX0-Wp),i1:Math.min(N-1,PX0+PXN-1+Wp),j0:Math.max(0,PX0-Wp),j1:Math.min(N-1,PX0+PXN-1+Wp)}}
function blendEdge(km,wm){wm=wm||WM;const top=+$('bScale').value||4096;
 const Wp=Math.max(1,Math.round(km*1000/MPP_W)),lo=PX0,hi=PX0+PXN-1,b=ringBounds(Wp),w=b.i1-b.i0+1,h=b.j1-b.j0+1,tmp=new Float32Array(w*h);
 for(let y=b.j0;y<=b.j1;y++)for(let x=b.i0;x<=b.i1;x++){
  if(x>=lo&&x<=hi&&y>=lo&&y<=hi)continue;
  const qx=clamp(x,lo,hi),qy=clamp(y,lo,hi),dd=Math.hypot(x-qx,y-qy);if(dd>Wp)continue;
  const ox=x<lo?lo-1:x>hi?hi+1:x,oy=y<lo?lo-1:y>hi?hi+1:y,delta=wm[qy*N+qx]-wm[oy*N+ox],t=clamp(1-(dd-1)/Wp,0,1);
  tmp[(y-b.j0)*w+(x-b.i0)]=delta*t*t*(3-2*t)}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=tmp[y*w+x];if(v!==0){const k=(y+b.j0)*N+x+b.i0,o=wm[k];wm[k]=Math.min(Math.max(o+v,Math.min(o,0)),Math.max(o,top))}}}
function bake(){const hm=HM.slice(),wm=WM.slice(),vis=objs.filter(o=>o.visible&&!o.isRef);
 for(const o of vis){if(o.mode==='max')continue;const bH=pieceBounds(o.piece,o.P,OFF,MPP_H,N),bW=pieceBounds(o.piece,o.P,0,MPP_W,N);
  if(bH)addPiece(hm,OFF,MPP_H,o.piece,o.P,bH,false);if(bW)addPiece(wm,0,MPP_W,o.piece,o.P,bW,true)}
 for(const o of vis){if(o.mode!=='max')continue;const bH=pieceBounds(o.piece,o.P,OFF,MPP_H,N),bW=pieceBounds(o.piece,o.P,0,MPP_W,N);
  if(bH)maxPiece(hm,OFF,MPP_H,o.piece,o.P,bH,false,o.level||0);if(bW)maxPiece(wm,0,MPP_W,o.piece,o.P,bW,true,o.level||0)}
 syncWM(FULLPLAY,hm,wm);if($('autoBlend').checked)blendEdge(+$('blendKm').value||3,wm);return{hm,wm}}

