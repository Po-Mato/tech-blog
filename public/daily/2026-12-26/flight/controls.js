import {controlsAt} from "./view.js";
import {limit} from "../paint.js";

// Absolute on mouse hover or tap. A drag is a relative stick with its origin
// under the first finger, so the player never needs to cover the plane.
export function dragged(v,origin,dx,dy){
  const portrait=v.aspect<1;
  const scaleX=Math.min(v.width*(portrait?.248:.237),v.height*.34,244);
  const scaleY=Math.min(v.height*(portrait?.177:.238),v.width*.327,187);
  return {x:limit(origin.x+dx/scaleX,-1,1),y:limit(origin.y-dy/scaleY,-1,1)};
}
export function controls(stage,{state,view,run,boost,halt,resume,skip,home,reviewKey}){
  const keys=new Set();
  const axes={
    ArrowRight:[1,0],KeyD:[1,0],ArrowLeft:[-1,0],KeyA:[-1,0],
    ArrowUp:[0,1],KeyW:[0,1],ArrowDown:[0,-1],KeyS:[0,-1]
  };
  let pointer=null,aim=null;
  const accepts=()=>state()==="play"||state()==="count";
  const blocked=e=>e.target instanceof Element&&e.target.closest("button,dialog,select");
  function direct(e){
    const rect=stage.getBoundingClientRect();
    return controlsAt(view(),e.clientX-rect.left,e.clientY-rect.top);
  }
  function reset(){
    keys.clear();aim=null;
    if(pointer&&stage.hasPointerCapture(pointer.id))stage.releasePointerCapture(pointer.id);
    pointer=null;
  }
  stage.addEventListener("pointerdown",e=>{
    if(!accepts()||e.button!==0||pointer||blocked(e))return;
    e.preventDefault();
    stage.focus({preventScroll:true});
    // The held target survives re-gripping. Wind offsets the plane, but
    // must not accumulate as a new steering command after each drag.
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,origin:aim??{x:run().x,y:run().y},moved:false};
    stage.setPointerCapture(e.pointerId);
    keys.clear();
  });
  stage.addEventListener("pointermove",e=>{
    if(!accepts())return;
    if(pointer){
      if(e.pointerId!==pointer.id)return;
      const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
      if(!pointer.moved&&Math.hypot(dx,dy)<4)return;
      pointer.moved=true;keys.clear();
      aim=dragged(view(),pointer.origin,dx,dy);
    }else if(e.pointerType==="mouse"&&!blocked(e)&&!keys.size)aim=direct(e);
  });
  stage.addEventListener("pointerup",e=>{
    if(pointer?.id!==e.pointerId)return;
    if(accepts()&&!pointer.moved)aim=direct(e);
    pointer=null;
  });
  for(const name of ["pointercancel","lostpointercapture"])stage.addEventListener(name,e=>{
    if(pointer?.id===e.pointerId)pointer=null;
  });
  stage.addEventListener("contextmenu",e=>{if(accepts())e.preventDefault()});
  function trap(e){
    const panel=stage.querySelector('.f-overlay:not([hidden])')||stage;
    const available=[...panel.querySelectorAll("button:not([disabled]),input:not([disabled]),a[href],select:not([disabled])")].filter(el=>el.getClientRects().length);
    if(!available.length)return;
    const first=available[0],last=available.at(-1);
    if(!available.includes(document.activeElement)){
      e.preventDefault();(e.shiftKey?last:first).focus();
    }else if(e.shiftKey?document.activeElement===first:document.activeElement===last){
      e.preventDefault();(e.shiftKey?last:first).focus();
    }
  }
  function down(e){
    if(state()==="lobby"||e.isComposing||e.altKey||e.metaKey||e.ctrlKey||document.querySelector("dialog[open]"))return;
    if(e.code==="Tab"){trap(e);return}
    if(state()==="review"){reviewKey(e);return}
    if(e.code==="Escape"||e.code==="KeyP"){
      e.preventDefault();if(e.repeat)return;
      if(accepts())halt();
      else if(state()==="pause")resume();
      else if(e.code==="Escape")home();
      return;
    }
    if(!accepts())return;
    if(Object.hasOwn(axes,e.code)){
      e.preventDefault();aim=null;keys.add(e.code);
      stage.focus({preventScroll:true});
    }else if(!blocked(e)&&e.code==="Space"){
      e.preventDefault();if(!e.repeat)boost();
    }else if(!blocked(e)&&state()==="count"&&e.code==="Enter"){
      e.preventDefault();if(!e.repeat)skip();
    }
  }
  function up(e){keys.delete(e.code)}
  function enable(){
    window.addEventListener("keydown",down);
    window.addEventListener("keyup",up);
  }
  function off(){
    reset();
    window.removeEventListener("keydown",down);
    window.removeEventListener("keyup",up);
  }
  function read(){
    if(aim)return {aim};
    let x=0,y=0;
    for(const key of keys){x+=axes[key][0];y+=axes[key][1]}
    return {x,y};
  }
  return {read,reset,enable,off};
}
