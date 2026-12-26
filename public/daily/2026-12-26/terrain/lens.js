// Camera shared by WebGL, Canvas and the accessible label overlay. The same
// perspective transform places every mark, including the scrubbed position.
const pi=Math.PI;
export const initialView=()=>({yaw:-.31,pitch:.62,zoom:1});
export const cap=(v,a,b)=>Math.min(b,Math.max(a,v));
export const turn=v=>Math.atan2(Math.sin(v),Math.cos(v));
export function rotate(pose,dx,dy){
  pose.yaw=turn(pose.yaw+dx);pose.pitch=cap(pose.pitch+dy,.21,pi*.5-.0001);
}
export function camera(view,w,h,focus=[0,3,0]){
  const yaw=view.yaw,pitch=view.pitch;
  const sa=Math.sin(yaw),ca=Math.cos(yaw),se=Math.sin(pitch),ce=Math.cos(pitch);
  const eye=232;
  // Normalised image coordinates as seen through a pinhole camera.
  function normal(x,y,z){
    const right=x*ca-z*sa,flat=x*sa+z*ca;
    const d=eye-flat*ce-y*se;
    return [right/d,(y*ce-flat*se)/d,d];
  }
  let l=10,r=-10,b=10,t=-10;
  for(const x of [-50,50])for(const y of [-6.6,13])for(const z of [-31,31]){
    const [u,v]=normal(x,y-3,z);
    l=Math.min(l,u);r=Math.max(r,u);b=Math.min(b,v);t=Math.max(t,v);
  }
  const fitted=Math.min((w*.947)/(r-l),(Math.max(h*.7,h-52))/(t-b));
  const focal=fitted*view.zoom;
  const xOffset=-(r+l)*fitted*.5,yOffset=(t+b)*fitted*.5-3;
  const fov=360/pi*Math.atan(h*.5/focal);
  const [cx,cy,cz]=focus;
  const origin=[cx+eye*sa*ce,cy+eye*se,cz+eye*ca*ce];
  function screen(x,y,z){
    const [u,v,d]=normal(x-cx,y-cy,z-cz);
    return [w*.5+xOffset+u*focal,h*.5+yOffset-v*focal,d];
  }
  const northUp=north=>{
    const [x,y]=screen(0,0,0),q=screen(Math.sin(north),0,-Math.cos(north));
    return Math.atan2(q[0]-x,y-q[1]);
  };
  return {w,h,view,origin,focus,xOffset,yOffset,fov,focal,screen,northUp};
}
