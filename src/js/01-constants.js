// ---------------- constants (CS2) ----------------
const N=4096,WORLD=57344,PLAY=14336,OFF=(WORLD-PLAY)/2;      // metres
const MPP_W=WORLD/N,MPP_H=PLAY/N;                              // 14 m/px and 3.5 m/px
const PX0=OFF/MPP_W,PXN=PLAY/MPP_W;                            // playable box in world-map pixels: 1536, 1024
const WM=new Float32Array(N*N),HM=new Float32Array(N*N);       // elevations in metres
let hmLoaded=false,staged=null,undoStack=[],layerVer=0,mipVer=-1;

