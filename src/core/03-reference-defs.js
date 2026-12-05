// ---- reference object definitions (data only) ----
const REFDEFS={ggb:{name:'Golden Gate Bridge',len:2737,main:1280,side:343,tower:227,clear:67,deckW:27.4,deckT:7.6,sag:144,legX:15.5}};
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;let t=l?((px-ax)*dx+(py-ay)*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(px-ax-t*dx,py-ay-t*dy)}
