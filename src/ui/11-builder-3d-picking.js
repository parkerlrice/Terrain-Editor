// ---- 3D picking / moving ----
const rc=new THREE.Raycaster(),ndc=new THREE.Vector2(),el=ren.domElement;
el.addEventListener('mousedown',e=>{if(e.button===1)e.preventDefault()});el.addEventListener('auxclick',e=>e.preventDefault());
function setRay(e){const r=el.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);rc.setFromCamera(ndc,cam)}
function pickTerrain(e){setRay(e);const o=rc.ray.origin,d=rc.ray.direction,u=upm();
 for(let t=1;t<700;t+=.3){const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t,ux=(x+50)/100,uz=(z+50)/100;if(ux<0||ux>1||uz<0||uz>1)continue;
  const fx=ux*(R-1),fz=uz*(R-1),i=Math.min(R-2,fx|0),j=Math.min(R-2,fz|0),tx=fx-i,tz=fz-j,k=j*R+i,
   h=((Hw[k]*(1-tx)+Hw[k+1]*tx)*(1-tz)+(Hw[k+R]*(1-tx)+Hw[k+R+1]*tx)*tz);
  if(y<h*u)return{wx:ux*WORLD,wy:uz*WORLD,y:y,h}}return null}
function planeHit(e,y){setRay(e);const t=new THREE.Vector3();return rc.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-y),t)?{wx:(t.x+50)/100*WORLD,wy:(t.z+50)/100*WORLD}:null}
el.addEventListener('pointerdown',e=>{if(startRot(e,el))return;if(e.button===0&&mode==='marquee'){mqStart(e,el);return}
 if(mode!=='place'||e.button!==0)return;
 const rp=refPick3D(e);if(rp){const items=grabItems(rp,e.shiftKey);if(!items)return;const y0=((rp.level||0)+REFDEFS[rp.ref].clear)*upm(),h=planeHit(e,y0);if(!h)return;el.setPointerCapture(e.pointerId);bdrag={y0,sx:h.wx,sy:h.wy,items};return}
 const p=pickTerrain(e),hit=p?objAt(p.wx,p.wy):null;if(!hit){if(!e.shiftKey)selectObj(null);return}
 const items=grabItems(hit,e.shiftKey);if(!items)return;const y0=p.y,h=planeHit(e,y0);if(!h)return;el.setPointerCapture(e.pointerId);bdrag={y0,sx:h.wx,sy:h.wy,items}});
el.addEventListener('pointermove',e=>{
 if(brot){touch();applyRot(brot.items,brot.px,brot.py,(e.clientX-brot.sx)*.01);syncProps();refreshB();return}
 if(mq){mqMove(e);return}
 if(bdrag){const h=planeHit(e,bdrag.y0);if(h){if(pendClick)pendClick.moved=true;touch();for(const it of bdrag.items){const o=objs.find(q=>q.id===it.id);if(o){o.P.x=it.px+h.wx-bdrag.sx;o.P.y=it.py+h.wy-bdrag.sy}}syncProps();refreshB()}return}
 if(e.buttons)return;const p=pickTerrain(e);if(p)hoverMsg(p.wx,p.wy)});
function setMode(m){mode=m;ctl.mouseButtons.LEFT=(m==='orbit')?THREE.MOUSE.ROTATE:-1;$('mOrbit').textContent=viewMode==='2d'?'Pan':'Orbit';bOv.style.cursor=m==='place'?'move':m==='marquee'?'crosshair':'grab';
 $('mOrbit').classList.toggle('on',m==='orbit');$('mPlace').classList.toggle('on',m==='place');$('mMarq').classList.toggle('on',m==='marquee');el.style.cursor=m==='place'?'move':m==='marquee'?'crosshair':'default';updateCtl()}
$('mOrbit').onclick=()=>runCmd('tool.orbit');$('mPlace').onclick=()=>runCmd('tool.move');$('mMarq').onclick=()=>runCmd('tool.marquee');
['ex','cmax','tintObj'].forEach(i=>$(i).oninput=refreshB);
function setView(w){ctl.target.set(0,0,0);if(w==='world')cam.position.set(0,75,95);else{cam.position.set(0,22,28)}ctl.update()}
function setViewMode(m){viewMode=m;const d2=m==='2d';el.style.display=d2?'none':'';bCv.style.display=bOv.style.display=d2?'block':'none';
 $('g3d').style.display=$('g3dv').style.display=d2?'none':'';$('g2d').style.display=d2?'':'none';
 $('v3d').classList.toggle('on',!d2);$('v2d').classList.toggle('on',d2);setMode(mode);if(d2&&!v2.fit)fit2D();refreshB()}
$('v3d').onclick=()=>runCmd('view.3d');$('v2d').onclick=()=>runCmd('view.2d');$('bcint').oninput=refreshB;$('vFit').onclick=()=>runCmd('view.frameWorld');
$('vWorld').onclick=()=>setView('world');$('vPlay').onclick=()=>setView('play');

