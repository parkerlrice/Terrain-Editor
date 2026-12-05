// ---------------- colour ramp ----------------
const RAMP=[[0,.30,.52,.25],[.25,.38,.55,.28],[.5,.5,.45,.34],[.75,.55,.52,.5],[1,.95,.95,.97]];
function ramp(t,o){t=t<0?0:t>1?1:t;for(let i=1;i<RAMP.length;i++)if(t<=RAMP[i][0]){const a=RAMP[i-1],b=RAMP[i],f=(t-a[0])/(b[0]-a[0]);
 o[0]=a[1]+(b[1]-a[1])*f;o[1]=a[2]+(b[2]-a[2])*f;o[2]=a[3]+(b[3]-a[3])*f;return}}

