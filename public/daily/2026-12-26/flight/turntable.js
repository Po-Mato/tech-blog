import {draw,limit,TAU} from "../paint.js";
import {badge,back} from "./software.js?v=9";

const angles=[[2.43,.36],[Math.PI,.035],[Math.PI/2,.015],[Math.PI,Math.PI/2],[0,.085]];
const keyDelta={ArrowLeft:[-.16,0],ArrowRight:[.16,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]};
const wrap=a=>(a%TAU+TAU)%TAU;
const degrees=a=>Math.round(a*360/TAU);
// Drawing on an independent surface keeps the flight scene and the user's
// view of the course intact. Neither surface runs a loop behind the other.
export function turntable(host,reduced){
  const field=host.querySelector("#h-pad"),mode=host.querySelector("#h-mode");
  const spin=host.querySelector("#h-spin"),angle=host.querySelector("#h-angle");
  const preset=[...host.querySelectorAll("[data-angle]")];
  const pose={phase:.45};
  let opened=false,scene,canvas,color,id=0,frame=0,then,rotating=false,drag,slot=0,dirty=true;
  function picture(){
    const w=field.clientWidth,h=field.clientHeight;
    if(!w||!h||!opened||!color)return;
    const scale=Math.min(2,window.devicePixelRatio||1,Math.sqrt(1550000/(w*h)));
    if(scene){
      try{
        scene.load(color);
        scene.render(pose,w,h,scale);
        const label=String(degrees(wrap(pose.yaw))%360).padStart(3,"0")+"° / "+degrees(pose.pitch)+"°";
        if(angle.textContent!==label)angle.textContent=label;
        return;
      }catch{fallback();return}
    }
    const x=Math.round(w*scale),y=Math.round(h*scale);
    if(canvas.width!==x||canvas.height!==y){canvas.width=x;canvas.height=y}
    const c=canvas.getContext("2d"),d=draw(c);
    c.clearRect(0,0,x,y);
    const rear=slot===4;
    if(rear)back(d,color,x/2,y*.53,Math.min(x/249,y/103),0,pose.phase);
    else d.at(x/2,y*.52,Math.min(x/497,y/220),-.045,()=>badge(d,color,pose.phase));
    angle.textContent=rear?"후면":"정면";
  }
  function schedule(){
    if(!frame&&opened&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  function invalidate(){dirty=true;schedule()}
  function stop(){if(frame)cancelAnimationFrame(frame);frame=0;then=undefined}
  function tick(t){
    frame=0;
    if(!opened||document.hidden){then=undefined;return}
    const lapse=then==null?0:Math.min(.07,(t-then)*.001);
    if(!dirty&&lapse>0&&lapse<.032){schedule();return}
    then=t;dirty=false;
    if(rotating){pose.yaw=wrap(pose.yaw+lapse*.43);pose.phase+=lapse}
    picture();
    if(rotating)schedule();
  }
  function visibility(){if(document.hidden)stop();else invalidate()}
  const observer=new ResizeObserver(invalidate);
  function selected(n){
    slot=n;
    for(const el of preset)el.setAttribute("aria-pressed",+el.dataset.angle===n);
  }
  function rotate(on){
    rotating=on;
    spin.setAttribute("aria-pressed",rotating);
    spin.querySelector("span").textContent=rotating?"멈춤":"자동 회전";
    if(on)selected(-1);
    invalidate();
  }
  function reset(n=0){
    rotate(false);selected(n);
    [pose.yaw,pose.pitch]=angles[n];
    invalidate();
  }
  function move(dx,dy){
    if(!scene)return;
    if(rotating)rotate(false);
    if(slot!==-1)selected(-1);
    pose.yaw=wrap(pose.yaw+dx);pose.pitch=limit(pose.pitch+dy,-Math.PI/2,Math.PI/2);
    invalidate();
  }
  for(const b of preset)b.onclick=()=>reset(+b.dataset.angle);
  spin.onclick=()=>rotate(!rotating);
  field.addEventListener("pointerdown",e=>{
    if(!scene||drag||e.button!==0)return;
    field.focus({preventScroll:true});
    field.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,id:e.pointerId};
    field.classList.add("moving");rotate(false);
  });
  field.addEventListener("pointermove",e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const unit=4.6/Math.max(230,field.clientWidth);
    move((e.clientX-drag.x)*unit,(drag.y-e.clientY)*unit);
    drag.x=e.clientX;drag.y=e.clientY;
  });
  function release(){
    if(drag&&field.hasPointerCapture(drag.id))field.releasePointerCapture(drag.id);
    drag=null;field.classList.remove("moving");
  }
  for(const ev of ["lostpointercapture","pointercancel","pointerup"])field.addEventListener(ev,e=>{if(drag?.id===e.pointerId)release()});
  field.addEventListener("keydown",e=>{
    if(!scene||e.metaKey||e.altKey||e.ctrlKey)return;
    if(e.key==="Home")reset();
    else if(keyDelta[e.key])move(...keyDelta[e.key]);
    else return;
    e.preventDefault();e.stopPropagation();
  });
  function contextLost(event){event.preventDefault();fallback()}
  function dispose(){
    release();
    if(canvas)canvas.removeEventListener("webglcontextlost",contextLost);
    if(scene){try{scene.close()}catch{/* Driver already released the surface. */}}
    scene=null;
  }
  function surface(){
    canvas=document.createElement("canvas");
    canvas.setAttribute("aria-hidden","true");field.replaceChildren(canvas);
  }
  function layout(kind){
    host.dataset.mode=kind;
    const volume=kind==="webgl";
    mode.textContent=volume?"끌기 또는 방향키로 회전":kind==="still"?"2D 기체 보기":"3D 준비 중";
    field.tabIndex=volume?0:-1;
    for(const b of preset)b.hidden=!volume&&![1,4].includes(+b.dataset.angle);
    spin.hidden=!volume;
    angle.hidden=kind==="loading";
  }
  function fallback(){
    if(!opened)return;
    dispose();surface();layout("still");reset(1);
  }
  function change(paint){
    color=paint;
    field.setAttribute("aria-label",paint.model+" · "+paint.name);
    invalidate();
  }
  function preference(){if(reduced.matches)rotate(false)}
  function close(){
    id++;opened=false;stop();
    reduced.removeEventListener("change",preference);
    document.removeEventListener("visibilitychange",visibility);
    observer.disconnect();dispose();field.replaceChildren();canvas=null;
  }
  async function open(paint){
    if(opened)close();
    const generation=++id;
    opened=true;pose.phase=.45;
    change(paint);surface();layout("loading");reset(1);
    observer.observe(field);
    document.addEventListener("visibilitychange",visibility);
    reduced.addEventListener("change",preference);
    try{
      const {exhibit}=await import("./exhibit.js");
      if(!opened||generation!==id)return;
      surface();
      canvas.addEventListener("webglcontextlost",contextLost);
      scene=exhibit(canvas);
      layout("webgl");reset();picture();
      if(scene&&!reduced.matches)rotate(true);
    }catch{if(generation===id)fallback()}
  }
  return {open,close,change};
}
