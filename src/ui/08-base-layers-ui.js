/* ---- base layer buttons ---- */
$('bNew').onclick=resetBase;
$('fHM').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)loadBase('HM',f)};
$('fWM').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)loadBase('WM',f)};
$('bExpHM').onclick=()=>runCmd('file.exportHeightmap');$('bExpWM').onclick=()=>runCmd('file.exportWorldmap');$('bExpBoth').onclick=()=>runCmd('file.exportBoth');
