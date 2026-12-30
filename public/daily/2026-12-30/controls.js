export function controls({live,move,pause}) {
 const buttons=["left","right","brake","boost"].map(k=>document.getElementById(k));
 const taps=new Map(),keys=new Map(), input={brake:false,boost:false};
 const commands={ArrowLeft:0,KeyA:0,ArrowRight:1,KeyD:1,ArrowDown:2,KeyS:2,ArrowUp:3,KeyW:3,Space:3};
 function active(){
   const down=new Set([...keys.values(),...taps.values()]);
   input.brake=down.has(2);input.boost=down.has(3);
   buttons.forEach((e,i)=>e.classList.toggle("active",down.has(i)));
 }
 function clear(){taps.clear();keys.clear();active()}
 const pulse=i=>{if(i<2)move(i===0?-1:1)};
 for(const [i,el] of buttons.entries()){
   el.addEventListener("pointerdown",e=>{
     if(!live()||e.button!==0)return;
     e.preventDefault();el.setPointerCapture(e.pointerId);
     taps.set(e.pointerId,i);pulse(i);active();
   });
   for(const type of ["pointerup","pointercancel","lostpointercapture"])
    el.addEventListener(type,e=>{taps.delete(e.pointerId);active()});
   el.addEventListener("contextmenu",e=>e.preventDefault());
   el.addEventListener("click",e=>{
     if(e.detail!==0||!live())return;
     pulse(i);
     if(i>=2){
       const key="assist"+i;
       if(keys.has(key))keys.delete(key);else keys.set(key,i);
       active();
     }
   });
 }
 window.addEventListener("keydown",e=>{
   if(e.metaKey||e.altKey||e.ctrlKey||document.querySelector("dialog[open]"))return;
   if(e.code==="KeyP"||e.code==="Escape"){
     if(!document.getElementById("play").hidden){
       e.preventDefault();
       if(!e.repeat)pause();
     }
     return;
   }
   if(!live()||!(e.code in commands))return;
   if(e.code==="Space"&&e.target.matches("button"))return;
   e.preventDefault();
   if(e.repeat||keys.has(e.code))return;
   keys.set(e.code,commands[e.code]);pulse(commands[e.code]);active();
 });
 window.addEventListener("keyup",e=>{if(keys.delete(e.code))active()});
 return {input,clear};
}
