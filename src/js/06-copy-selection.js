// ---- copy selection -> staged piece ----
function pieceLevels(w,h,d,m){const lv=[{w,h,d,m}];
 while(lv.length<9&&lv[lv.length-1].w>6){const p=lv[lv.length-1],nw=(p.w+1)>>1,nh=(p.h+1)>>1,o=new Float32Array(nw*nh),om=p.m?new Float32Array(nw*nh):null;
  for(let y=0;y<nh;y++)for(let x=0;x<nw;x++){let s=0,sm=0;for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){const xx=2*x+dx,yy=2*y+dy;if(xx<p.w&&yy<p.h){s+=p.d[yy*p.w+xx];if(om)sm+=p.m[yy*p.w+xx]}}o[y*nw+x]=s*.25;if(om)om[y*nw+x]=sm*.25}
  lv.push({w:nw,h:nh,d:o,m:om})}
 return lv}
function buildPiece(){
 let x0=1e9,y0=1e9,x1=-1,y1=-1;
 for(let y=0;y<MN;y++)for(let x=0;x<MN;x++)if(mask[y*MN+x]>.002){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
 if(x1<0)return null;
 const n=S.n,sx0=Math.max(0,Math.floor(x0/MN*n)-2),sy0=Math.max(0,Math.floor(y0/MN*n)-2),sx1=Math.min(n-1,Math.ceil((x1+1)/MN*n)+2),sy1=Math.min(n-1,Math.ceil((y1+1)/MN*n)+2);
 const w=sx1-sx0+1,h=sy1-sy0+1,d=new Float32Array(w*h),wgt=new Float32Array(w*h),base=+$('base').value||0,cl=$('clampB').checked;let peak=0;
 for(let y=0;y<h;y++){const fy=clamp((sy0+y+.5)/n*MN-.5,0,MN-1.001),j=fy|0,ty=fy-j;
  for(let x=0;x<w;x++){const fx=clamp((sx0+x+.5)/n*MN-.5,0,MN-1.001),i=fx|0,tx=fx-i,k=j*MN+i;
   const m=(mask[k]*(1-tx)+mask[k+1]*tx)*(1-ty)+(mask[k+MN]*(1-tx)+mask[k+MN+1]*tx)*ty;
   if(m<=.002)continue;wgt[y*w+x]=m;let rel=S.d[(sy0+y)*n+sx0+x]-base;if(cl&&rel<0)rel=0;rel*=m;d[y*w+x]=rel;if(rel>peak)peak=rel}}
 const lv=pieceLevels(w,h,d,wgt);
 return{w,h,mpp:S.mpp,lv,peak,baseElev:base}}
$('copy').onclick=async()=>{
 if(!S){say('src','Open a source PNG first.',true);return}
 say('src','Building object…');await tick();
 const pc=buildPiece();if(!pc){say('src','Make a selection first (Brush or Lasso).',true);return}
 const nm=(S.name||'object').replace(/\.png$/i,'').replace(/[-_ ]*image$/i,'').slice(0,24)||'object';
 const o=addObject(pc,nm+' '+(objs.filter(q=>q.name.startsWith(nm)).length+1));setMode('place');
 say('src',`Added "${o.name}" to the builder: ${(pc.w*pc.mpp/1000).toFixed(1)} x ${(pc.h*pc.mpp/1000).toFixed(1)} km, peak +${Math.round(pc.peak)} m above base. Drag it into place on the right.`)};

