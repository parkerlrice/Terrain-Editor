// ---- terrain pieces: mip levels used when sampling ----
function pieceLevels(w,h,d,m){const lv=[{w,h,d,m}];
 while(lv.length<9&&lv[lv.length-1].w>6){const p=lv[lv.length-1],nw=(p.w+1)>>1,nh=(p.h+1)>>1,o=new Float32Array(nw*nh),om=p.m?new Float32Array(nw*nh):null;
  for(let y=0;y<nh;y++)for(let x=0;x<nw;x++){let s=0,sm=0;for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){const xx=2*x+dx,yy=2*y+dy;if(xx<p.w&&yy<p.h){s+=p.d[yy*p.w+xx];if(om)sm+=p.m[yy*p.w+xx]}}o[y*nw+x]=s*.25;if(om)om[y*nw+x]=sm*.25}
  lv.push({w:nw,h:nh,d:o,m:om})}
 return lv}
