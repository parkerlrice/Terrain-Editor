/* ---- base layer buttons ---- */
$('bNew').onclick=resetBase;
$('fHM').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)loadBase('HM',f)};
$('fWM').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)loadBase('WM',f)};
$('bExpHM').onclick=()=>exportKinds(['HM'],download);$('bExpWM').onclick=()=>exportKinds(['WM'],download);$('bExpBoth').onclick=()=>exportKinds(['HM','WM'],download);
