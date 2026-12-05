'use strict';
const $=id=>document.getElementById(id),tick=()=>new Promise(r=>setTimeout(r,30));
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
function say(which,msg,err){const e=$(which==='src'?'srcInfo':'bldInfo');e.textContent=msg;e.classList.toggle('err',!!err)}

