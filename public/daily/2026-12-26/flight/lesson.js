import {position} from "./course.js";
import {parseRoute,routeHash,conditions} from "./missions.js";
import {begin,stepFrame,windAt} from "./simulation.js?v=5";
import {limit} from "../paint.js";

// All indices presented to the player are 1-based. Only the simulation's
// next cursor is zero-based. The recommended drill always contains its anchor.
export const speeds=[.5,.75,1];
export const clipSize=5;
export function windowOf(course,num){
  const count=course.rings.length;
  const target=Number.isInteger(num)?limit(num,1,count):1;
  const first=limit(target-2,1,Math.max(1,count-clipSize+1));
  return {first,last:Math.min(count,first+clipSize-1),target};
}
export function lessonHash(route,num,speed){
  return routeHash(route).replace("#flight/","#flight/drill/")+"/"+num+"/"+(speed*100);
}
export function lessonRoute(hash,stations){
  const m=/^#flight\/drill\/(m\/\d{1,2}|s\/\d{2,3}\/(?:26|25)\/\d{1,2})\/([1-9]\d?)\/(50|75|100)$/.exec(hash);
  if(!m)return null;
  const route=parseRoute("#flight/"+m[1],stations);
  if(routeHash(route)!=="#flight/"+m[1])return null;
  const s=stations.find(site=>site.id===route.id);
  return conditions(s,route)?{route,num:+m[2],speed:+m[3]/100}:null;
}
export function startLesson(course,num,speed){
  const {first,last,target}=windowOf(course,num);
  const previous=course.rings[first-2];
  // Retain absolute positions and world time. Moving hoops, gusts, terrain
  // and hazards all have their normal course phase when we reach the target.
  const distance=previous?previous.at:0;
  const clock=distance/course.velocity;
  const length=course.rings[last-1].at+course.velocity*.54;
  const part={...course,length,rings:course.rings.slice(0,last),need:last-first+1,
    hazards:course.hazards.filter(h=>h.at>distance&&h.at<length)};
  const r=begin(part);
  const [x,y]=previous?position(previous,clock):[0,0];
  const drill={first,last,target,distance,speed:speeds.includes(speed)?speed:1,
    crossings:[],contacts:[],finished:false};
  // Independent attempts start centered at the preceding hoop with full
  // heat and focus. A rehearsal does not inherit a prior score or velocity.
  return Object.assign(r,{x,y,distance,time:clock,next:first-1,wind:windAt(part,clock),drill});
}
export function trainFrame(r,input,delta){
  stepFrame(r,input,Math.min(delta,.09)*r.drill.speed);
  for(const e of r.signals){
    if(e.type==="hit"||e.type==="shield")r.drill.contacts.push(e);
    if(e.type==="gate"||e.type==="miss")r.drill.crossings.push(e);
  }
  r.drill.finished=r.status!=="flying";
}
export function focusGate(events,length,anchor=0){
  if(anchor>0&&anchor<=length)return anchor;
  const missed=events.filter(e=>e.type==="miss"||e.type==="hit").sort((a,b)=>a.num-b.num);
  if(missed.length)return missed[0].num;
  const off=events.filter(e=>e.type==="gate"&&!e.centered);
  if(off.length)return off.sort((a,b)=>Math.hypot(b.u,b.v)-Math.hypot(a.u,a.v))[0].num;
  return 1;
}
export function correction(e){
  if(!e||e.type==="hit"||e.type==="shield")return null;
  // The forward view uses +x to the right and +y upwards. u/v are the
  // signed differences in that hoop's own radii, measured at the crossing.
  const {u,v}=e;
  const distance=Math.hypot(u,v);
  const horizontal=Math.abs(u)>=Math.abs(v)*.53?(u<0?"오른쪽":"왼쪽"):"";
  const vertical=Math.abs(v)>=Math.abs(u)*.53?(v<0?"위":"아래"):"";
  return {direction:e.centered?"":([horizontal,vertical].filter(Boolean).join(" ")),
    distance,offset:Math.round(distance*100)};
}
