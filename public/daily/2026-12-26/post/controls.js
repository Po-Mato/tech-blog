import {$} from "./labels.js";
import {moves} from "./panel.js";
import {altitude} from "./fall.js";

const panes=()=>document.querySelector("dialog[open]");
export function controls({ready,aim,lens,point,move,release,exitWide}){
  const pad=$("pad");
  let drag=null,hold=null,timer=0;
  function stopDrag(){
    if(drag&&pad.hasPointerCapture(drag.id))pad.releasePointerCapture(drag.id);
    drag=null;
  }
  function stopHold(){
    if(timer)clearTimeout(timer);
    timer=0;hold=null;
  }
  function stop(){stopDrag();stopHold()}
  function map(e,frame){
    const {v,r}=frame;
    return [(e.clientX-r.left)*v.w/r.width,(e.clientY-r.top)*v.h/r.height];
  }
  function direct(e){
    if(drag?.id!==e.pointerId||!ready()||panes())return;
    const {v,dx,dz}=drag;
    const hit=v.ground(...map(e,drag));
    if(!hit)return;
    point((hit[0]+dx)*4,(hit[1]+dz)*4);
  }
  pad.addEventListener("pointerdown",e=>{
    const v=lens();
    if(!v||!ready()||panes()||e.button||!e.isPrimary)return;
    stop();
    const r=pad.getBoundingClientRect();
    const [x,y]=map(e,{v,r}),hit=v.ground(x,y);
    if(!hit)return;
    const start=aim(),u=start.x/4,z=start.z/4;
    const [cx,cy,d]=v.project([u,altitude+2.4,z]);
    const grab=Math.hypot(x-cx,y-cy)<=Math.max(14*v.w/r.width,3.21*v.focal/d);
    drag={v,r,id:e.pointerId,dx:grab?u-hit[0]:0,dz:grab?z-hit[1]:0};
    try{pad.setPointerCapture(e.pointerId)}catch{drag=null;return}
    if(!grab)direct(e);
  });
  pad.addEventListener("pointermove",e=>direct(e));
  pad.addEventListener("pointerup",e=>{
    if(drag?.id!==e.pointerId)return;
    direct(e);stopDrag();
  });
  for(const event of ["lostpointercapture","pointercancel"])pad.addEventListener(event,stopDrag);
  for(const [name,dx,dz] of moves){
    const btn=$(name);
    let repeat=false;
    btn.addEventListener("pointerdown",e=>{
      if(e.button||!e.isPrimary||!ready()||panes())return;
      stop();repeat=false;
      hold=e.pointerId;
      const first=performance.now();
      const step=()=>{
        if(hold!==e.pointerId||!ready()||panes()){stopHold();return}
        const held=performance.now()-first;
        repeat=true;
        if(!move(dx,dz)){stopHold();return}
        timer=setTimeout(step,held>1220?35:83);
      };
      timer=setTimeout(step,286);
      try{btn.setPointerCapture(e.pointerId)}catch{stopHold()}
    });
    btn.onclick=e=>{
      if(!ready()||panes())return;
      if(!repeat||e.detail===0)move(dx,dz);
      repeat=false;
    };
    btn.oncontextmenu=e=>e.preventDefault();
    for(const event of ["pointerup","lostpointercapture","pointercancel","pointerleave"])btn.addEventListener(event,stopHold);
  }
  window.addEventListener("blur",stop);
  document.addEventListener("visibilitychange",stop);
  window.addEventListener("keydown",e=>{
    if(panes()||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
    if(e.key==="Escape"){exitWide();return}
    if(!ready())return;
    const key=e.key;
    if(e.target!==document.body&&!$("sport").contains(e.target))return;
    if(key.startsWith("Arrow")){
      const next=moves.find(([k])=>key.slice(5).toLowerCase()===k);
      if(!next)return;
      e.preventDefault();stop();
      const [,dx,dz]=next;
      move(dx*(e.shiftKey?4:1),dz*(e.shiftKey?4:1));return;
    }
    if((key===" "||key==="Enter")&&(e.target===pad||e.target===document.body)){
      e.preventDefault();if(!e.repeat)release();
    }
  });
  return stop;
}
