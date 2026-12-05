// ---- bilinear lookup in a 4096 layer ----
function bl(a,fx,fy){const x=clamp(fx,0,N-1.001),y=clamp(fy,0,N-1.001),i=x|0,j=y|0,tx=x-i,ty=y-j,k=j*N+i;
 return(a[k]*(1-tx)+a[k+1]*tx)*(1-ty)+(a[k+N]*(1-tx)+a[k+N+1]*tx)*ty}
