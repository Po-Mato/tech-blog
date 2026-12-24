import * as art from "./art.js";
import {places} from "./model.js";
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const surface=()=>document.createElement("canvas");
const prepare=(el,size)=>{
  if(el.width!==size || el.height!==size)el.width=el.height=size;
  const c=el.getContext("2d");
  c.setTransform(size/1000,0,0,size/1000,0,0);
  return c;
};

export function attach({canvas,poster,onTouch,onMode}){
  const ground=surface(),vitrine=surface(),scene=surface();
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const particles=art.createSnow(1987,190);
  let size,world=null,place=places[0],angle=0,shown=0,speed=0;
  let front,base,picture,background=null,big=false,frame,run=0,then=0,storm=0;
  let moving=!motion.matches,visible=true,ready=false,drag=null,off=false,serial=0;
  function drawModel(){
    base.clearRect(0,0,1000,1000);
    front.clearRect(0,0,1000,1000);
    if(!world){
      base.drawImage(background,0,0,1000,1000);
      return;
    }
    art.footShadow(base);art.sky(base,place,shown);
    const lights=world.render(place.id,shown,size);
    base.save();art.clip(base);base.drawImage(scene,0,0,1000,1000);base.restore();
    art.illumination(base,lights);
    art.glass(front);art.pedestal(front,place);
  }
  function compose(){
    picture.clearRect(0,0,1000,1000);
    picture.drawImage(ground,0,0,1000,1000);
    art.snow(picture,particles,run,storm,false);
    art.snow(picture,particles,run,storm,true);
    if(world)picture.drawImage(vitrine,0,0,1000,1000);
  }
  function configure(force=false){
    const target=big?1400:clamp(Math.round(canvas.getBoundingClientRect().width*Math.min(2,devicePixelRatio||1)),680,1240);
    if(!force&&size===target)return;
    size=target;base=prepare(ground,size);front=prepare(vitrine,size);picture=prepare(canvas,size);
    if(ready){drawModel();compose()}
  }
  function request(){
    if(!frame&&ready&&visible&&!document.hidden)frame=requestAnimationFrame(step);
  }
  function step(ms){
    frame=0;
    if(ms-then<1000/45 && !drag){request();return}
    const dt=Math.min((ms-then)*.001,.046);then=ms;run+=dt;
    if(!drag){
      angle=clamp(angle+speed*dt,-.87,.87);
      speed*=Math.exp(-6*dt);
    }
    storm=Math.max(0,storm-dt*.44);
    const next=place.angle+angle+(motion.matches?0:.085*storm*storm*Math.sin(23*run));
    const delta=next-shown;
    if(Math.abs(delta)>.0015){
      shown=next;
      if(world)drawModel();
    }
    if(moving||storm||drag||Math.abs(speed)>.006)art.moveSnow(particles,dt,run,storm,delta);
    compose();
    if(moving||storm||Math.abs(speed)>.006)request();
  }
  function shake(){
    if(!ready)return;
    if(!moving||motion.matches){
      for(const p of particles){p.h=(p.h+.27+p.v*3.35)%1}
      compose();
    }else{storm=1;request()}
    onTouch();
  }
  function freeze(){
    moving=!moving;
    if(!moving){storm=0;speed=0}
    else request();
    return moving;
  }
  function center(){speed=angle=storm=0;shown=place.angle;if(ready){drawModel();compose()}}
  // The first frame and the non-WebGL view use the same baked, full-resolution
  // scene. Load the turntable only on interaction, keeping typing responsive.
  const scenes=new Map([[places[0].id,poster]]);
  function describe(){
    canvas.dataset.mode=world?"3d":off?"image":"preview";
    canvas.setAttribute("aria-label",place.scene+" 스노우볼. "+(off?"":"좌우로 드래그하거나 방향키로 돌리고, ")+"누르면 눈이 흩날립니다.");
    onMode(!off);
  }
  function disableWorld(){
    world=null;off=true;describe();
    select(place).catch(()=>canvas.dispatchEvent(new Event("no-preview")));
  }
  let preparing;
  async function enableWorld(){
    if(world||off)return;
    if(preparing)return preparing;
    preparing=(async()=>{
      try{
        if(!scene.getContext("webgl2",{antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:"low-power"}))throw Error();
        const {newWorld}=await import("./village.js");
        world=newWorld(scene);
        scene.addEventListener("webglcontextlost",disableWorld,{once:true});
        if(ready){drawModel();compose()}
        describe();
      }catch{
        world?.dispose();world=null;off=true;describe();
        if(ready){drawModel();compose()}
      }
    })();
    return preparing;
  }
  async function select(next){
    place=next;
    const seq=++serial;
    ready=false;speed=angle=storm=0;shown=place.angle;
    drag=null;canvas.classList.remove("grabbing");
    if(!world){
      if(!scenes.has(next.id)){
        const img=new Image();
        img.src=new URL("./art/"+next.id+".webp",import.meta.url);
        scenes.set(next.id,img);
      }
      const image=scenes.get(next.id);
      try{await image.decode()}catch(error){
        scenes.delete(next.id);
        await enableWorld();
        if(!world)throw error;
      }
      if(seq!==serial)return;
      background=image;
    }
    ready=true;
    try{configure(true)}catch(error){
      ready=false;
      if(!world)throw error;
      world.dispose();world=null;off=true;
      return select(next);
    }
    describe();
    canvas.dataset.place=place.id;
    poster.hidden=true;
    canvas.style.opacity="1";request();
  }
  async function init(next){
    await select(next);
    document.fonts.ready.then(()=>{if(world&&ready)configure(true)});
  }
  function begin(e){
    if(!ready||!e.isPrimary||e.button!==0||drag)return;
    enableWorld();
    drag={id:e.pointerId,start:e.clientX,move:e.clientX,startY:e.clientY,
      last:e.timeStamp,changed:false,origin:angle};
    speed=0;
    canvas.setPointerCapture(e.pointerId);
  }
  function move(e){
    if(!drag||drag.id!==e.pointerId)return;
    const dist=e.clientX-drag.start,range=Math.max(250,canvas.clientWidth);
    if(!drag.changed&&Math.abs(dist)<4)return;
    drag.changed=true;canvas.classList.add("grabbing");
    const dx=(e.clientX-drag.move)/range;
    speed=clamp(dx*1400/Math.max(10,e.timeStamp-drag.last),-1.65,1.65);
    angle=clamp(drag.origin+2.97*dist/range,-.87,.87);
    drag.move=e.clientX;drag.last=e.timeStamp;
    if(!world&&moving)storm=.85;
    request();
  }
  function end(e){
    if(!drag||drag.id!==e.pointerId)return;
    const prev=drag;drag=null;
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    canvas.classList.remove("grabbing");
    if(e.type!=="pointerup"||e.timeStamp-prev.last>78||!moving)speed=0;
    if(e.type==="pointerup"&&!prev.changed&&Math.abs(e.clientY-prev.startY)<9)shake();
    else if(e.type==="pointerup"&&prev.changed&&moving){storm=Math.max(storm,.38);request()}
  }
  canvas.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse"&&ready)enableWorld()});
  canvas.addEventListener("pointerdown",begin);
  canvas.addEventListener("pointermove",move);
  for(const name of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(name,end);
  canvas.addEventListener("keydown",e=>{
    if(e.key==="Enter"||e.key===" "){e.preventDefault();if(!e.repeat)shake();return}
    if(e.key==="Home"){e.preventDefault();center();return}
    if(!off&&["ArrowRight","ArrowLeft"].includes(e.key)){
      enableWorld();
      e.preventDefault();angle=clamp(angle+(e.key==="ArrowRight"?.146:-.146),-.87,.87);request();
    }
  });
  new ResizeObserver(()=>configure()).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)request()}).observe(canvas);
  document.addEventListener("visibilitychange",request);
  motion.addEventListener("change",()=>{if(motion.matches){moving=false;storm=0;canvas.dispatchEvent(new Event("stop-snow"))}});
  function snapshot(){
    if(!ready)throw Error("스노우볼을 준비하고 있어요.");
    const previous=shown;
    try{
      big=true;shown=place.angle;configure(true);
      const copy=surface();copy.width=copy.height=size;
      copy.getContext("2d").drawImage(canvas,0,0);
      return copy;
    }finally{shown=previous;big=false;configure(true)}
  }
  return {init,select,shake,freeze,center,snapshot,get moving(){return moving},get ready(){return ready},get interactive(){return !!world&&!off}};
}
