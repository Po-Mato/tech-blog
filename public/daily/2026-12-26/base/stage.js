import {limit} from "../paint.js";
import {backdrop,iceDust} from "./backdrop.js";
import {atTrain,park,timeTable} from "./track.js";
import {lensFor} from "./lens.js";
import {anchors,spots,rig,touchPad,nearer} from "./controls.js";

const $=id=>document.getElementById("b-"+id);
const pressed=(btn,flag)=>btn.setAttribute("aria-pressed",String(flag));
export function stage({focus,announce,audio}){
  const rail=timeTable(),orbit=rig(),box=$("world"),pad=$("orbit");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const frame=$("frame"),back=$("sky"),fx=$("flakes");
  const panel=$("markers"),labels=spots.map(id=>[$("pin-"+id),id]);
  const context=canvas=>canvas.getContext("2d",{alpha:true});
  const weather=context(back),dust=context(fx);
  let current=null,projection,epoch=0,load=0,clock=0,animation=0,last=0,view=null,signature="";
  let still=false,visible=true,pending=true,playing=!reduced.matches,kind="",fallback=false,sky=null;
  let labelsOn=false,ready=false,camera,quality=1,frames=0,moving=0,profile;
  function wake(){
    if(view&&current&&!animation&&!document.hidden&&visible)animation=requestAnimationFrame(draw);
  }
  function request(){pending=true;wake()}
  function sleep(){cancelAnimationFrame(animation);animation=0;last=0;audio.hush()}
  function active(){
    pressed($("play"),playing);
    $("play").setAttribute("aria-label",playing?"기지 움직임 멈추기":"기지 움직임 재생");
    $("play").querySelector("use").setAttribute("href",playing?"#i-pause":"#i-play");
  }
  function showLabels(){
    pressed($("pins"),labelsOn);
    panel.hidden=!labelsOn||!ready;
    if(!panel.hidden)request();
  }
  function align(){
    if(panel.hidden)return;
    const {w,h}=projection;
    const taken=[{x:27,y:24,width:46},{x:w-27,y:24,width:46}];
    if(view.stop)taken.push({x:w/2,y:25,width:176});
    const hits=labels.map(([btn,key])=>{
      const [x,y,z]=projection.project(anchors[key]);
      return {btn,x,y,z,key};
    }).sort((a,b)=>a.z-b.z);
    for(const {btn,x,y,z,key} of hits){
      const bw=btn.offsetWidth||67,bh=btn.offsetHeight||36;
      const left=limit(x,bw/2+6,w-bw/2-6);
      const top=limit(y,bh/2+7,h-bh/2-7);
      // Test edges of occupied labels, not just fixed rows. Short landscape
      // canvases can require a small sideways shift around the tower roof.
      const xs=[left],ys=[top];
      for(const p of taken){
        const dx=(p.width+bw)/2+6;
        xs.push(p.x-dx,p.x+dx);
        ys.push(p.y-bh-6,p.y+bh+6);
      }
      let free=null,score=Infinity;
      for(const a of xs)for(const b of ys){
        if(a<bw/2+5||a>w-bw/2-5||b<bh/2+5||b>h-bh/2-5)continue;
        const offset=(a-x)**2+(b-y)**2;
        if(offset>=score||taken.some(p=>Math.abs(p.x-a)<(p.width+bw)/2+5&&Math.abs(p.y-b)<bh+5))continue;
        free={x:a,y:b,width:bw};score=offset;
      }
      const covered=!free||z<=0||x<0||x>w||y<0||y>h;
      const wire=$("wire-"+key);
      btn.style.visibility=covered?"hidden":"";
      btn.inert=covered;
      wire.hidden=covered||score<(bh*.54)**2;
      if(covered)continue;
      if(!wire.hidden){
        wire.style.width=Math.sqrt(score)+"px";
        const angle=Math.atan2(free.y-y,free.x-x);
        wire.style.transform="translate3d("+x+"px,"+y+"px,0) rotate("+angle+"rad)";
      }
      btn.style.transform="translate3d("+Math.round(free.x-bw*.5)+"px,"+Math.round(free.y-bh*.5)+"px,0)";
      pressed(btn,view.zone===key);
      taken.push(free);
    }
  }
  function paper(light,w,h){
    if(sky!==light||back.width!==w||back.height!==h){
      back.width=fx.width=w;back.height=fx.height=h;
      backdrop(weather,light,w,h);sky=light;
    }
  }
  function scene(w,h,time){
    paper(view,w,h);
    const volume=current.render(orbit.view(),view,time,w,h);
    iceDust(dust,view,volume,time);
    return volume;
  }
  function draw(now){
    animation=0;
    if(!view||!current||!visible||document.hidden)return;
    const {width,height}=pad.getBoundingClientRect();
    if(!width||!height)return;
    const dt=last?(now-last)/1000:0;
    const low=kind==="canvas";
    if(!pending&&last&&dt<(low?.065:.029)){wake();return}
    if(++frames>25&&last&&playing){
      moving=.925*moving+.075*dt;
      if(quality>.7&&moving>(low?.119:.058)){quality*=.867;moving=0}
    }
    last=now;
    const elapsed=Math.min(dt,.11);
    const transition=orbit.step(elapsed),travel=rail.step(elapsed,playing);
    view.track=rail.current();
    audio.move(view,view.track,playing,travel);
    if(playing)clock+=Math.min(.18,dt);
    const budget=low?283000:1110000;
    const ratio=quality*Math.min(low?1.15:1.85,Math.max(1,devicePixelRatio||1),Math.sqrt(budget/(width*height)));
    const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
    try{
      scene(w,h,clock);
    }catch(error){fail(error);return}
    projection=lensFor(orbit.view().params,width,height,orbit.view().zoom);
    if(!ready){
      ready=true;box.dataset.renderer=kind;box.removeAttribute("aria-busy");
      $("loading").hidden=true;$("card").disabled=false;showLabels();
    }
    pending=false;align();
    const angle=orbit.view().params[3];
    $("north").style.transform="rotate("+angle+"rad)";
    const scale=orbit.reading();
    const zoom=Math.round(100*scale);
    if(box.dataset.zoom!==String(zoom)){
      box.dataset.zoom=String(zoom);
      $("reset").title="현재 "+zoom+"% · 처음 구도";
      $("reset").setAttribute("aria-label","처음 구도 · 현재 "+zoom+"%");
    }
    $("plus").disabled=scale>=(view.zone==="field"?2.28:1.67)-.0001;
    $("minus").disabled=scale<=.7801;
    const movingNow=String(transition||travel);
    if(box.dataset.moving!==movingNow)box.dataset.moving=movingNow;
    if(!still&&(playing||transition||travel))wake();else last=0;
  }
  function cleanup(){
    sleep();cancelInput();ready=false;
    camera?.removeEventListener("webglcontextlost",onLost);
    if(current){
      try{current.dispose()}catch{/* WebGL may have stopped already. */}
    }
    current=null;camera=null;frame.replaceChildren();
    delete box.dataset.renderer;delete box.dataset.zoom;projection=null;
    $("card").disabled=true;panel.hidden=true;
  }
  async function install(seq){
    load=seq;
    const {hardware,software}=await import("./model.js");
    if(!view||seq!==epoch)return;
    const target=()=>document.createElement("canvas");
    let canvas=target();
    let option="canvas";
    if(!fallback&&typeof WebGL2RenderingContext!=="undefined"){
      try{
        const gl=canvas.getContext("webgl2",{alpha:true,antialias:true,powerPreference:"high-performance"});
        if(gl){
          current=hardware(canvas,gl,profile);option="webgl";
          canvas.addEventListener("webglcontextlost",onLost);
        }
      }catch{canvas=target();fallback=true}
    }
    if(!current){
      const cpu=await import("../aerial/rasterizer.js");
      if(!view||seq!==epoch)return;
      current=software(canvas,profile,cpu);
    }
    camera=canvas;kind=option;load=0;
    frame.replaceChildren(canvas);frames=moving=0;quality=1;
    request();
  }
  function fail(){
    cleanup();load=0;
    if(!view)return;
    if(kind==="webgl"&&!fallback){
      fallback=true;start();
      return;
    }
    box.dataset.renderer="failed";box.removeAttribute("aria-busy");
    $("loading").hidden=true;$("error").hidden=false;
  }
  function onLost(e){
    e.preventDefault();
    if(view&&kind==="webgl")fail();
  }
  function start(){
    const seq=++epoch;
    $("loading").hidden=false;$("error").hidden=true;box.setAttribute("aria-busy","true");
    install(seq).catch(()=>{if(epoch===seq)fail()});
  }
  const cancelInput=touchPad(pad,orbit,request,()=>projection,key=>focus(key),(v,x,y)=>{
    if(view?.stop)return null;
    if(view?.zone==="field"&&atTrain(v,rail.current(),x,y))return "train";
    return nearer(v,x,y);
  });
  const resize=new ResizeObserver(request);resize.observe(box);
  new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    if(!visible)sleep();else request();
  }).observe(box);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)sleep();else request()});
  reduced.addEventListener("change",e=>{
    if(e.matches){
      playing=false;orbit.reset(true);active();request();
    }
  });
  $("play").onclick=()=>{playing=!playing;active();last=0;request()};
  $("pins").onclick=()=>{labelsOn=!labelsOn;showLabels()};
  for(const [btn,id] of labels)btn.onclick=()=>focus(id);
  $("right").onclick=()=>{orbit.orbit(-Math.PI/6,0);request()};
  $("left").onclick=()=>{orbit.orbit(Math.PI/6,0);request()};
  $("plus").onclick=()=>{orbit.scale(orbit.reading()*1.24);request()};
  $("minus").onclick=()=>{orbit.scale(orbit.reading()/1.24);request()};
  $("reset").onclick=()=>{orbit.reset(reduced.matches);request();announce("카메라를 처음 구도로 돌렸어요.")};
  $("retry").onclick=()=>{cleanup();fallback=true;start()};
  function update(data,stats,instant=false){
    const changed=!view||view.zone!==data.zone||view.stop!==data.stop;
    const id=JSON.stringify([stats.hangar.hull,stats.hangar.skin,stats.hangar.open,
      stats.flight.stars,stats.gallery.count,stats.tower.solved,stats.stamps.at,stats.stamps.places]);
    profile=stats;view=data;
    if(changed||instant){
      const jump=instant||reduced.matches||!ready;
      const {duration,track}=rail.aim(data.stop||0,jump);
      orbit.aim(data.zone,jump,data.stop?park(data.stop):undefined,data.stop?duration:.69,track?rail.arc:null);
      labelsOn=false;showLabels();
    }
    if(id!==signature){cleanup();epoch++;load=0;signature=id}
    if(current)request();
    else if(!load&&box.dataset.renderer!=="failed")start();
    active();
  }
  // Let the browser finish its PNG encoder in an idle frame. Rendering
  // continuously can otherwise starve toBlob on software WebGL. Explicit
  // user input and navigation still schedule individual renders.
  function rest(freeze){
    still=freeze;
    if(still)sleep();else request();
  }
  function shot(){
    if(!view||!current||!ready)throw Error("Scene not ready");
    view.track=rail.current();
    const ratio=1.55,w=kind==="webgl"?1536:1092,h=Math.round(w/ratio);
    const image=document.createElement("canvas");image.width=w;image.height=h;
    const c=context(image);
    try{
      scene(w,h,clock);
      for(const source of [back,camera,fx])c.drawImage(source,0,0);
    }finally{request()}
    return image;
  }
  function close(){
    epoch++;load=0;view=null;still=false;cleanup();rail.reset();clock=0;sky=null;profile=null;
  }
  return {close,update,shot,rest};
}
