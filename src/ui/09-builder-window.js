/* =====================================================================
   BUILDER WINDOW
   ===================================================================== */
const R=512,bldBox=$('bldBox'),ren=new THREE.WebGLRenderer({antialias:true});bldBox.insertBefore(ren.domElement,bldBox.firstChild);
ren.domElement.style.cssText='position:absolute;left:0;top:0';
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9fb8cc);
const cam=new THREE.PerspectiveCamera(50,1,.5,1500);cam.position.set(0,75,95);
const ctl=new THREE.OrbitControls(cam,ren.domElement);ctl.maxPolarAngle=Math.PI*.495;
ctl.mouseButtons={LEFT:THREE.MOUSE.ROTATE,MIDDLE:THREE.MOUSE.ROTATE,RIGHT:THREE.MOUSE.PAN};   // middle (wheel click) = orbit, right = pan, wheel scroll = zoom
scene.add(new THREE.HemisphereLight(0xffffff,0x556677,.6));const sun=new THREE.DirectionalLight(0xfff2dd,.9);sun.position.set(-60,80,40);scene.add(sun);
function mkMesh(size,mat){const g=new THREE.PlaneGeometry(size,size,R-1,R-1);g.rotateX(-Math.PI/2);g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(R*R*3),3));return[g,new THREE.Mesh(g,mat)]}
const[geoW,meshW]=mkMesh(100,new THREE.MeshLambertMaterial({vertexColors:true}));scene.add(meshW);
const[geoP,meshP]=mkMesh(25,new THREE.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));scene.add(meshP);
const Hw=new Float32Array(R*R),Hp=new Float32Array(R*R);
const PER=4*(R-1),wallGeo=new THREE.BufferGeometry();wallGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(PER*2*3),3));
{const idx=[];for(let i=0;i<PER;i++){const a=2*i,b=2*((i+1)%PER);idx.push(a,b,a+1,b,b+1,a+1)}wallGeo.setIndex(idx)}
const wall=new THREE.Mesh(wallGeo,new THREE.MeshBasicMaterial({color:0xff9020,transparent:true,opacity:.28,side:THREE.DoubleSide,depthWrite:false}));scene.add(wall);
const wallLine=new THREE.LineLoop(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xff7a00}));wallLine.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(PER*3),3));scene.add(wallLine);

const refGroup=new THREE.Group();scene.add(refGroup);
