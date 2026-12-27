import {backdrop,iceDust} from "../base/backdrop.js";
import {limit,mix} from "../paint.js";
import {$,label,pressed,icon} from "./panel.js";
import {order} from "./weather.js";

const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)");
const ctx=c=>c.getContext("2d",{alpha:true});
const pictures=order.map(i=>"site-"+i);
const fillTop=([[x,y,z],size],v)=>{
  const [left,top,depth]=v.project([x,y,z]);
  const w=size*v.focal/depth;
  return {x:left/v.w,y:top/v.h,width:w/v.w,height:.947*w/v.h};
};
const boxes=[
  [[-8.002,2.48,.653],6.77],
  [[0,2.754,-4.772],6.84],
  [[8.075,2.99,.684],6.378]
];
export function theater(){
  const region=$("world"),surface=$("view"),paper=$("sky"),lights=$("sparks");
  const air=ctx(paper),glow=ctx(lights),motion=reduced();
  let view=null,screen,canvas,fx,epoch=0,busy=false,kind="",fallback=false;
  let playing=!motion.matches,visible=true,frame=0,dirty=false,resting=false;
  let last=0,time=0,ratio=1,average=0,samples=0;
  let sky=null,prev=null,blend=1,ready=false,toast=0;
  function wake(){
    if(!frame&&view&&screen&&!document.hidden&&visible)frame=requestAnimationFrame(draw);
  }
  function request(){dirty=true;wake()}
  function stop(){cancelAnimationFrame(frame);frame=last=0}
  function motionButton(){
    const button=$("motion");
    pressed(button,playing);
    label(button,playing?"마을 움직임 멈추기":"마을 움직임 재생");
    button.innerHTML=icon(playing?"pause":"play");
  }
  function align(v){
    for(const [i,key] of pictures.entries()){
      const a=fillTop(boxes[i],v);
      const style=$(key).style;
      style.width=(a.width*100).toFixed(3)+"%";style.height=(a.height*100).toFixed(3)+"%";
      style.left=(a.x*100).toFixed(3)+"%";style.top=(a.y*100).toFixed(3)+"%";
    }
  }
  function scene(s,t,w,h,still=false){
    const changed=sky!==s.hour||paper.width!==w||paper.height!==h;
    if(changed){
      if(paper.width!==w||paper.height!==h){paper.width=lights.width=w;paper.height=lights.height=h}
      backdrop(air,s,w,h);sky=s.hour;
    }
    const v=screen.render(s,t,w,h);
    iceDust(glow,s,v,t);fx.paint(glow,s,v,t);
    if(!still&&(changed||!ready))align(v);
    return v;
  }
  function light(data,was,value){
    const v={...data};
    for(const key of ["key","rim","bottom","fill","deep","field"])v[key]=mix(was[key],data[key],value);
    for(const prop of ["warm","night"])v[prop]=was[prop]*(1-value)+data[prop]*value;
    const crossing=Math.abs(was.hour-data.hour)>12;
    v.hour=crossing&&data.hour===0?23+value*(.99999):crossing?.9999*(1-value)+23:was.hour*(1-value)+data.hour*value;
    return v;
  }
  function draw(now){
    frame=0;
    if(!view||!screen||document.hidden||!visible)return;
    const w=region.clientWidth,h=region.clientHeight;
    if(!w||!h)return;
    const cpu=kind==="canvas";
    const dt=last?(now-last)*.001:0;
    if(!dirty&&last&&dt<(cpu?.064:.030)){wake();return}
    if(playing&&++samples>22&&last){
      average=.88*average+.12*dt;
      if(ratio>.714&&average>(cpu?.12:.057)){ratio*=.871;average=0}
    }
    last=now;dirty=false;
    const ms=Math.min(.164,dt);
    if(playing)time+=ms;
    const budget=cpu?249000:1060000;
    const scale=ratio*Math.min(cpu?1.15:1.862,Math.max(1,devicePixelRatio||1),Math.sqrt(budget/(w*h)));
    try{
      blend=playing?limit(blend+ms/.325):1;
      const state=prev&&blend<1?light(view,prev,blend):view;
      scene(state,time,Math.round(w*scale),Math.round(h*scale));
    }catch{fault();return}
    if(!ready){
      ready=true;region.dataset.renderer=kind;region.removeAttribute("aria-busy");
      $("loading").hidden=true;$("error").hidden=true;
    }
    if(playing&&!resting)wake();else last=0;
  }
  function cleanup(){
    stop();ready=false;
    canvas?.removeEventListener("webglcontextlost",lost);
    if(screen){
      try{screen.dispose()}catch{/* context was already lost */}
    }
    screen=null;canvas=null;surface.replaceChildren();
    delete region.dataset.renderer;
  }
  function fault(){
    cleanup();busy=false;
    if(!view)return;
    if(kind==="webgl"&&!fallback){fallback=true;start();return}
    region.dataset.renderer="failed";region.removeAttribute("aria-busy");
    $("loading").hidden=true;$("error").hidden=false;
  }
  function lost(e){
    e.preventDefault();
    if(view&&kind==="webgl")fault();
  }
  async function install(seq){
    const [{hardware,software},effects]=await Promise.all([import("./scene.js"),import("./embers.js")]);
    if(!view||seq!==epoch)return;
    let el=document.createElement("canvas");
    if(!fallback&&typeof WebGL2RenderingContext!=="undefined"){
      try{
        const gl=el.getContext("webgl2",{alpha:true,antialias:true});
        if(gl){
          screen=hardware(el,gl);kind="webgl";
          el.addEventListener("webglcontextlost",lost);
        }
      }catch{el=document.createElement("canvas");fallback=true}
    }
    if(!screen){
      const cpu=await import("../aerial/rasterizer.js");
      if(!view||seq!==epoch)return;
      screen=software(el,cpu);kind="canvas";
    }
    busy=false;canvas=el;fx=effects;
    surface.replaceChildren(canvas);samples=average=0;ratio=1;
    request();
  }
  function start(){
    busy=true;const seq=++epoch;
    $("loading").hidden=false;$("error").hidden=true;region.setAttribute("aria-busy","true");
    install(seq).catch(()=>{if(seq===epoch)fault()});
  }
  function update(data,animate=false){
    if(animate&&playing&&ready&&!motion.matches&&view?.hour!==data.hour){
      prev=view;blend=0;
    }else{prev=null;blend=1}
    view=data;
    if(screen)request();
    else if(!busy&&region.dataset.renderer!=="failed")start();
  }
  function flash(message,warning=false){
    const notice=$("earned");
    clearTimeout(toast);
    notice.textContent=message;
    notice.hidden=!message;notice.classList.toggle("ht-warning",warning);
    if(!message)return;
    toast=setTimeout(()=>{notice.hidden=true},motion.matches?1310:990);
  }
  function rest(value){
    resting=value;if(resting)stop();else request();
  }
  function shot(){
    if(!ready||!view)return null;
    const w=kind==="canvas"?1008:1488,h=Math.round(w*.623);
    const out=document.createElement("canvas");out.width=w;out.height=h;
    const c=ctx(out);
    try{
      scene(view,time,w,h,true);
      for(const source of [paper,canvas,lights])c.drawImage(source,0,0);
    }finally{sky=null;request()}
    return out;
  }
  function close(){
    epoch++;view=null;busy=resting=false;cleanup();prev=sky=null;blend=1;time=0;flash("");
  }
  new ResizeObserver(request).observe(region);
  new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    if(!visible)stop();else request();
  }).observe(region);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();else request()});
  motion.addEventListener("change",e=>{if(e.matches){playing=false;motionButton();request()}});
  $("motion").onclick=()=>{playing=!playing;motionButton();last=0;request()};
  $("retry").onclick=()=>{cleanup();fallback=true;start()};
  motionButton();
  return {close,shot,update,rest,flash};
}
