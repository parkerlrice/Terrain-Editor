/* =====================================================================
   BASE LAYERS: reset / open / export
   ===================================================================== */
$('bNew').onclick=()=>{baseMode='flat';baseNames={hm:'',wm:''};layerVer++;const g=+$('ground').value||0;WM.fill(g);HM.fill(g);hmLoaded=false;refreshB();say('bld',`Base terrain reset to flat at ${g} m. Objects were kept.`)};
async function loadBuilder(kind,f){
 say('bld','Reading '+f.name+'…');await tick();
 try{const img=await decodePNG(await f.arrayBuffer()),{f:fr,warn}=pngToFraction(img),sc=+$('bScale').value||4096;let a=fr,w2='';
  if(img.w!==N||img.h!==N){a=new Float32Array(N*N);w2=`Resampled ${img.w}x${img.h} to 4096. `;
   for(let y=0;y<N;y++){const fy=clamp((y+.5)*img.h/N-.5,0,img.h-1.001),j=fy|0,ty=fy-j;for(let x=0;x<N;x++){const fx=clamp((x+.5)*img.w/N-.5,0,img.w-1.001),i=fx|0,tx=fx-i,k=j*img.w+i;
    a[y*N+x]=(fr[k]*(1-tx)+fr[k+1]*tx)*(1-ty)+(fr[k+img.w]*(1-tx)+fr[k+img.w+1]*tx)*ty}}}
  const tgt=kind==='HM'?HM:WM;for(let i=0;i<N*N;i++)tgt[i]=a[i]*sc;
  if(kind==='HM'){hmLoaded=true;syncWM(FULLPLAY)}
  else if(!hmLoaded){for(let y=0;y<N;y++){const fy=clamp(PX0+(y+.5)/4-.5,0,N-1.001),j=fy|0,ty=fy-j;for(let x=0;x<N;x++){const fx=clamp(PX0+(x+.5)/4-.5,0,N-1.001),i=fx|0,tx=fx-i,k=j*N+i;
    HM[y*N+x]=(WM[k]*(1-tx)+WM[k+1]*tx)*(1-ty)+(WM[k+N]*(1-tx)+WM[k+N+1]*tx)*ty}}
   w2+='Heightmap was empty, so it was upsampled from the world map centre. '}
  else syncWM(FULLPLAY);
  baseMode='files';baseNames[kind.toLowerCase()]=f.name;layerVer++;refreshB();
  say('bld',`${kind==='HM'?'Heightmap':'World map'} loaded as the base terrain. ${warn}${w2}`)}catch(err){say('bld','Could not read that PNG: '+err.message,true)}}
$('fHM').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)loadBuilder('HM',f)};
$('fWM').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)loadBuilder('WM',f)};
async function exportKinds(kinds){
 say('bld','Merging objects at full resolution…');await tick();const{hm,wm}=bake();let msg=[],bad=0;
 for(const kind of kinds){say('bld','Encoding '+(kind==='HM'?'Heightmap':'Worldmap')+'.png… (a few seconds)');await tick();
  const{blob,clipped}=await encodePNG16(kind==='HM'?hm:wm,+$('bScale').value||4096);
  download(blob,kind==='HM'?'Heightmap.png':'Worldmap.png');msg.push(`${kind==='HM'?'Heightmap':'Worldmap'}.png (${(blob.size/1048576).toFixed(1)} MB)`);
  if(clipped){bad+=clipped}}
 say('bld',`Exported ${msg.join(' and ')}: 4096x4096, 16-bit.`+(bad?` WARNING: ${bad} pixels were outside 0–${$('bScale').value} m and got clipped.`:''),!!bad)}
$('bExpHM').onclick=()=>exportKinds(['HM']);$('bExpWM').onclick=()=>exportKinds(['WM']);$('bExpBoth').onclick=()=>exportKinds(['HM','WM']);

