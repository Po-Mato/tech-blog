import {limit,lerp} from "../paint.js";
import {angles,blend} from "./lens.js";
import {sites} from "./weather.js";

// World coordinates used for the pinned shortcuts. The selected building
// remains selectable in the text list even when the camera is very close.
export const anchors={
  flight:[-3.36,1.34,5.388],tower:[-3.4,6.6,-5.45],studio:[10.71,4.66,-.53],
  hangar:[-8.89,2.83,-.32],post:[1.83,2.68,-.59],power:[7.62,4.1,-6.19]
};
export const spots=sites.slice(1);
const range={
  flight:4.2,tower:3.88,studio:3.8,hangar:3.76,post:2.84,power:3.4
};
export function nearer(v,x,y){
  const screen=spots.map(zone=>{
    const [left,top,dist]=v.project(anchors[zone]);
    const reach=Math.max(19,range[zone]*v.focal/dist);
    const offset=Math.hypot(x-left,y-top)/reach;
    return {zone,offset,dist};
  });
  const hit=screen.filter(s=>s.dist>0&&s.offset<=1).sort((a,b)=>a.offset-b.offset);
  return hit.length?hit[0].zone:null;
}
export function rig(){
  let zone="field",next=angles.field,params=next.slice(),zoom=1,from=null,age=0,initial=1;
  let duration=.69,arc=null;
  const view=()=>({params,zoom});
  function aim(name,instant,target=angles[name],seconds=.69,follow=null){
    zone=name;next=target;duration=seconds;arc=follow;
    if(instant){
      from=null;params=next.slice();zoom=1;
    }else{
      from=params.slice();initial=zoom;age=0;
    }
  }
  function step(dt){
    if(!from)return false;
    age=Math.min(1,age+dt/duration);
    const q=age*age*(3-2*age);
    params=blend(from,next,q);
    if(arc){
      const [x,z]=arc(q);
      params[0]+=x;params[2]+=z;params[4]+=.137*Math.sin(Math.PI*q);
    }
    zoom=lerp(initial,1,q)-.16*Math.sin(q*Math.PI);
    if(age>=1){from=null;params=next.slice();zoom=1}
    return !!from;
  }
  function orbit(x,y){
    from=null;
    params[3]=Math.atan2(Math.sin(params[3]+x),Math.cos(params[3]+x));
    params[4]=limit(params[4]+y,.18,1.425);
  }
  function scale(factor){
    from=null;zoom=limit(factor,.78,zone==="field"?2.28:1.67);
  }
  return {view,aim,step,orbit,scale,reset:instant=>aim(zone,instant,next),reading:()=>zoom,travel:()=>!!from};
}

export function touchPad(el,rig,paint,getProjection,pick,target=nearer){
  const active=new Map();
  let start=null,length=0,zoom=1,selected=null;
  const local=e=>{
    const r=el.getBoundingClientRect();
    return {x:e.clientX-r.x,y:e.clientY-r.y};
  };
  function span(){
    const [a,b]=[...active.values()];
    return Math.max(12,Math.hypot(a.x-b.x,a.y-b.y));
  }
  el.onpointerdown=e=>{
    selected=null;
    if(active.size>=2||e.button!==0)return;
    active.set(e.pointerId,local(e));
    el.setPointerCapture(e.pointerId);
    if(active.size===2){start=null;length=span();zoom=rig.reading()}
    else start=local(e);
    el.classList.add("holding");
  };
  el.onpointermove=e=>{
    const prev=active.get(e.pointerId);
    if(!prev)return;
    const p=local(e);
    if(start&&Math.hypot(start.x-p.x,start.y-p.y)<5)return;
    start=null;active.set(e.pointerId,p);
    if(active.size===2)rig.scale(zoom*span()/length);
    else rig.orbit((prev.x-p.x)*4.22/Math.max(270,el.clientWidth),(p.y-prev.y)*1.8/Math.max(264,el.clientHeight));
    paint();
  };
  const end=(e,choose)=>{
    if(!active.has(e.pointerId))return;
    const v=getProjection(),tap=start,p=local(e);
    active.delete(e.pointerId);start=null;
    if(!active.size)el.classList.remove("holding");
    if(choose&&tap&&v&&Math.hypot(p.x-tap.x,p.y-tap.y)<7){
      selected=target(v,p.x,p.y);
    }
  };
  // Resolve the hit before the camera moves, but change the view on click.
  // Scrolling during pointerup can dispatch the synthetic touch click to a
  // new control under the finger (for example, the second station).
  el.onclick=()=>{
    const hit=selected;selected=null;
    if(hit)pick(hit);
  };
  el.onpointerup=e=>end(e,true);
  el.onpointercancel=el.onlostpointercapture=e=>end(e,false);
  function keys(e){
    const key=e.key;
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    if(key==="ArrowLeft")rig.orbit(.237,0);
    else if(key==="ArrowRight")rig.orbit(-.237,0);
    else if(key==="ArrowUp")rig.orbit(0,.115);
    else if(key==="ArrowDown")rig.orbit(0,-.115);
    else if(key==="+"||key==="=")rig.scale(rig.reading()*1.16);
    else if(key==="-")rig.scale(rig.reading()/1.16);
    else if(key==="0")rig.reset(true);
    else return;
    e.preventDefault();paint();
  }
  el.onkeydown=keys;
  el.addEventListener("wheel",e=>{
    if(!e.shiftKey)return;
    e.preventDefault();
    rig.scale(rig.reading()*Math.exp(-limit(e.deltaY||e.deltaX,-150,150)*.0025));paint();
  },{passive:false});
  return ()=>{
    start=null;
    for(const n of active.keys())if(el.hasPointerCapture(n))el.releasePointerCapture(n);
    active.clear();selected=null;el.classList.remove("holding");
  };
}
