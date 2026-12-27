import {backdrop} from "../base/backdrop.js";
import {$,hide} from "./labels.js";
import {moment,weather,viewpoint,delay,within,postcardTime} from "./optics.js";
import {paint} from "./marks.js";
import {instruments} from "./panel.js";

const ctx=canvas=>canvas.getContext("2d",{alpha:true});
const atEnd=view=>moment(view,0).total+delay;
const make=()=>document.createElement("canvas");
export const prefers=()=>matchMedia("(prefers-reduced-motion: reduce)");
export function theater({arrive,notify,signal}){
  const region=$("field"),surface=$("surface"),back=$("back"),front=$("front");
  const paper=ctx(back),marks=ctx(front),reduce=prefers();
  let screen=null,view=null,light=null,canvas=null,key=-1,renderKind="",seq=0;
  let clock=0,last=0,t=0,id=0,visible=true,dirty=false,scale=1,dt=0,measures=0;
  let running=false,watching=false,ready=false,busy=false,fallback=false;
  let zoomed=false,follow=!reduce.matches,moving=!reduce.matches;
  let shown=null,tone="",step=0,anchor=false;
  const menuOpen=()=>!!document.querySelector("dialog[open]");
  const stats=()=>({running,zoomed,follow,moving,ready,renderKind,watching,t});
  function wake(){
    if(!id&&view&&screen&&!document.hidden&&(visible||running))id=requestAnimationFrame(paintFrame);
  }
  function request(){dirty=true;wake()}
  function rest(){cancelAnimationFrame(id);id=last=0}
  function clean(){
    rest();ready=false;
    canvas?.removeEventListener("webglcontextlost",lost);
    if(screen){
      try{screen.dispose()}catch{/* Context loss can release it before this call. */}
    }
    screen=canvas=shown=null;
    surface.replaceChildren();
    delete region.dataset.renderer;
  }
  function fail(){
    clean();busy=false;
    if(!view)return;
    if(renderKind==="webgl"&&!fallback){fallback=true;load();return}
    hide("loading",true);hide("error",false);region.removeAttribute("aria-busy");
    region.dataset.renderer=renderKind="failed";running=false;
    notify();
    if(view.phase==="flight")arrive();
  }
  function lost(e){
    e.preventDefault();
    if(view&&renderKind==="webgl")fail();
  }
  async function install(token){
    const {hardware,software}=await import("./world.js");
    if(!view||token!==seq)return;
    let el=make();
    if(!fallback&&typeof WebGL2RenderingContext!=="undefined"){
      try{
        const gl=el.getContext("webgl2",{alpha:true,antialias:true});
        if(gl){
          screen=hardware(el,gl);renderKind="webgl";
          el.addEventListener("webglcontextlost",lost);
        }
      }catch{el=make();fallback=true}
    }
    if(!screen){
      const adapter=await import("../aerial/rasterizer.js");
      if(!view||token!==seq)return;
      screen=software(el,adapter);renderKind="canvas";
    }
    canvas=el;surface.replaceChildren(el);
    busy=false;scale=1;dt=measures=0;request();
  }
  function load(){
    const token=++seq;busy=true;
    hide("loading",false);hide("error",true);region.setAttribute("aria-busy","true");
    install(token).catch(()=>{if(token===seq)fail()});
  }
  function render(state,s,at,now,w,h,ratio,poster=false){
    if(back.width!==w||back.height!==h){
      back.width=front.width=w;back.height=front.height=h;key=-1;
    }
    if(key!==s.hour){
      backdrop(paper,s,w,h);key=s.hour;
    }
    const flight=moment(state,at),model={view:state,light:s,flight};
    let lens=viewpoint(w,h,flight,poster?false:zoomed&&anchor,poster||follow,poster);
    if(zoomed&&state.free&&!within(lens,state.aim)){
      zoomed=false;notify();lens=viewpoint(w,h,flight,false,false);
    }
    screen.render(model,now,lens);
    paint(marks,model,lens,now,{ratio,clean:poster});
    return {flight,lens};
  }
  function paintFrame(now){
    id=0;
    if(!view||!screen||document.hidden||(!visible&&!running))return;
    const w=region.clientWidth,h=region.clientHeight;
    if(!w||!h)return;
    const cpu=renderKind==="canvas";
    const elapsed=last?(now-last)*.001:0;
    if(!dirty&&last&&elapsed<(cpu?.048:running?.014:.029)){wake();return}
    if(menuOpen()&&running){pause();return}
    if(!dirty&&last&&++measures>14){
      dt=.914*dt+.086*elapsed;
      if(scale>.76&&dt>(cpu?.116:.071)){scale*=.879;dt=0}
    }
    last=now;dirty=false;
    const ms=Math.min(.145,elapsed);
    const ambient=moving&&view.phase!=="flight"&&!watching&&!menuOpen();
    if(ambient||running)clock+=ms;
    if(running)t+=ms;
    const limit=cpu?358000:1140000;
    const factor=scale*Math.min(cpu?1.34:2,Math.max(1,window.devicePixelRatio||1),Math.sqrt(limit/(w*h)));
    let current;
    try{
      current=render(view,light,t,clock,Math.round(w*factor),Math.round(h*factor),factor);
    }catch{fail();return}
    const {flight}=current;
    shown=current.lens;
    if(!ready){
      ready=true;region.dataset.renderer=renderKind;region.removeAttribute("aria-busy");
      hide("loading",true);hide("error",true);notify();
      document.fonts?.ready.then(request);
    }
    if(running&&view.phase==="flight"){
      const sound=flight.packet.landed?"touch":flight.packet.h<=8?"ring":flight.packet.open>.31?"open":"";
      if(sound!==tone){
        tone=sound;
        if(sound==="open"||sound==="ring"&&view.drop.stamp||sound==="touch")signal(sound);
      }
    }
    if(view.phase==="flight"||view.shown)instruments(view,flight,running);
    if(running&&t>=flight.total+delay){
      running=watching=false;t=flight.total+delay;
      if(view.phase==="flight"){arrive();return}
      notify();
    }
    if(running||ambient)wake();else last=0;
  }
  function update(data,replay){
    const sameLeg=view?.leg===data.leg;
    rest();step++;
    if(!sameLeg)light=weather(data.leg);
    view=data;running=watching=false;
    t=data.shown?atEnd(data):0;
    zoomed=anchor=false;tone="";
    if(replay&&data.shown&&!reduce.matches&&renderKind!=="failed"){
      t=0;running=watching=true;
    }
    if(data.phase==="flight"){
      if(reduce.matches||!screen&&!busy&&renderKind==="failed"){
        const here=step;queueMicrotask(()=>{if(here===step&&view===data)arrive()});
      }else running=true;
    }
    if(!screen&&!busy&&renderKind!=="failed")load();
    request();notify();
  }
  function alter(data){
    if(!view?.free||!data.free)return;
    view=data;request();
  }
  function pause(){
    rest();running=false;notify();
    if(view)request();
  }
  function resume(){
    last=0;request();
  }
  function togglePlay(){
    if(!ready||!view||!view.shown&&view.phase!=="flight")return;
    if(running){pause();return}
    if(t>=atEnd(view))t=0;
    if(view.shown)watching=true;
    last=0;running=true;request();notify();
  }
  function skip(){
    if(view?.phase!=="flight")return;
    running=false;arrive();
  }
  function seek(q){
    if(!view?.shown||!Number.isFinite(q))return;
    running=false;watching=q<1;
    t=q>=1?atEnd(view):Math.max(0,q)*moment(view,0).total;
    request();notify();
  }
  function toggle(flag){
    if(flag==="follow")follow=!follow;
    if(flag==="motion")moving=!moving;
    if(flag==="zoom"){
      if(!view?.free||!shown)return false;
      anchor=view.aim;
      zoomed=!zoomed;
    }
    request();notify();return true;
  }
  function shot(data){
    if(!ready||!screen)return null;
    const w=renderKind==="canvas"?1176:1640,h=Math.round(w*.613);
    const state={...data,phase:"flight",free:false},s=weather(state.leg);
    const at=postcardTime(state);
    const out=make();out.width=w;out.height=h;
    try{
      render(state,s,at,at,w,h,1.887,true);
      const c=ctx(out);
      for(const source of [back,canvas,front])c.drawImage(source,0,0);
    }catch{return null}finally{key=-1;request()}
    return out;
  }
  function close(){
    seq++;step++;view=light=null;busy=running=watching=false;
    clean();renderKind="";key=-1;clock=t=0;
  }
  new ResizeObserver(request).observe(region);
  new IntersectionObserver(entries=>{
    visible=entries.at(-1).isIntersecting;
    if(!visible&&!running)rest();else request();
  }).observe(region);
  document.addEventListener("visibilitychange",()=>{if(document.hidden){pause();rest()}else resume()});
  document.addEventListener("close",()=>{if(view&&!menuOpen())resume()},true);
  reduce.addEventListener("change",e=>{
    if(!e.matches)return;
    moving=follow=false;pause();request();
  });
  $("retry").onclick=()=>{
    if(!view)return;
    clean();fallback=true;load();
  };
  return {stats,close,update,alter,shot,pause,togglePlay,skip,seek,toggle,lens:()=>shown};
}
