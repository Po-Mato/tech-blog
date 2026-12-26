// Spherical, route-aligned coordinates in kilometres. The great circle from
// A to B is z=0. Positive z lies on the right of an observer facing B.
export const radius=6371,rad=Math.PI/180;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const unit=a=>{const scale=Math.hypot(...a);return a.map(v=>v/scale)};
const clamp1=x=>Math.max(-1,Math.min(1,x));
function earth(lat,lon){
  const a=lat*rad,b=lon*rad,r=Math.cos(a);
  return [r*Math.cos(b),r*Math.sin(b),Math.sin(a)];
}
export function transect(left,right){
  const a=earth(left.lat,left.lon),b=earth(right.lat,right.lon);
  const distance=2*radius*Math.atan2(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),Math.hypot(a[0]+b[0],a[1]+b[1],a[2]+b[2]));
  if(!Number.isFinite(distance)||distance<.001||Math.abs(distance-Math.PI*radius)<.001)throw new RangeError("Select two distinct stations");
  const m=unit(a.map((v,i)=>v+b[i])),e=unit(b.map((v,i)=>v-a[i])),s=cross(e,m);
  function locate(x,z=0){
    const ax=x/radius,az=z/radius;
    const k=Math.cos(az),h=k*Math.cos(ax),j=k*Math.sin(ax),l=Math.sin(az);
    const lon=Math.atan2(h*m[1]+j*e[1]+l*s[1],h*m[0]+j*e[0]+l*s[0])/rad;
    const lat=Math.asin(clamp1(h*m[2]+j*e[2]+l*s[2]))/rad;
    return {lat,lon};
  }
  function place({lat,lon}){
    const p=earth(lat,lon);
    return {x:radius*Math.atan2(dot(p,e),dot(p,m)),z:radius*Math.asin(clamp1(dot(p,s)))};
  }
  const width=Math.max(14,distance*1.48),depth=width*.62;
  const north=Math.atan2(e[2],-s[2]);
  return {left,right,width,depth,distance,north,locate,place};
}
