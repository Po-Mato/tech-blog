import {limit} from "../paint.js";

// One projection for WebGL, the software renderer, the cockpit display and controls.
// World +X is east. The plane flies north toward -Z. Shrinking the device never
// changes gate hit boxes, control speed or the recorded path.
export function viewSize(width,height){
  const aspect=limit(width/height,.28,4);
  const d=20,hh=limit(8.46*Math.sqrt(1.45/aspect),7.14,13.2),hw=hh*aspect;
  return {width,height,aspect,d,hh,hw,ux:Math.min(hw*.815,16.2),uy:hh*limit(.45+.144*aspect,.518,.674)};
}
export function frameView(size,x=0,y=0,scene="play"){
  const {hh,ux,uy}=size;
  const lobby=scene==="lobby";
  const horizon=lobby?.385:.348;
  return {...size,horizon,lobby,cx:lobby?0:x*ux*.237,cy:hh*(lobby?.42:.465)+y*uy*.14};
}
export function project(v,x,y,distance){
  const f=v.d/Math.max(.1,v.d+distance);
  return {x:(.5+f*(x-v.cx)/(v.hw*2))*v.width,y:(v.horizon-f*(y-v.cy)/(v.hh*2))*v.height,f};
}
export function screen(v,x,y,distance=0){return project(v,x*v.ux,y*v.uy,distance)}
export function span(v,rx,ry,distance=0){
  const f=v.d/Math.max(.1,v.d+distance);
  return {rx:f*rx*v.ux*v.width/(2*v.hw),ry:f*ry*v.uy*v.height/(2*v.hh)};
}
export function controlsAt(v,px,py){
  return {x:limit((px/v.width-.5)*2*v.hw/(v.ux*(1-.237)),-1,1),
    y:limit((.348+.465/2-py/v.height)*2*v.hh/(v.uy*(1-.14)),-1,1)};
}
export function hero(v,t){
  const portrait=v.aspect<.91;
  const tight=v.aspect>=.91&&v.aspect<1.25;
  const centerX=portrait?.481:tight?.671:.656;
  const centerY=portrait?.397:tight?.421:.47;
  const scale=Math.min(v.hw*(portrait?.156:tight?.09:.094),v.hh*(portrait?.136:.183));
  return {x:v.cx+(centerX-.5)*2*v.hw,y:v.cy+(v.horizon-centerY)*2*v.hh+.15*Math.sin(t*1.72),
    size:scale,roll:-.092+Math.sin(t*.88)*.084,pitch:.009+.053*Math.sin(t*1.21),
    yaw:2.38+Math.cos(t*.43)*.19};
}
export const craftSize=v=>Math.min(v.hw*.0424,v.hh*.0528);
