import {limit} from "../paint.js";
import {labelFor,lengthOf,fit,focus,rounded,frameIn,measure} from "./exposure.js";
import {get,icon,write,toggle} from "./panel.js";
import {shutter} from "./shutter.js";

export function camera({rig,onPhoto,onExit,reduced,tease}){
  const screen=get("screen"),box=get("reticle"),dialog=get("camera");
  const sound=shutter();
  const points=new Map();
  let world,s,v,pinch=null,playing=false,up=0,raf=0,last=0,live=false,silent=true,lease=0;
  const run=()=>{if(!raf&&live&&!document.hidden)raf=requestAnimationFrame(tick)};
  function frame(){
    if(!live||!world)return;
    const size=get("window");
    if(!size.clientHeight||!size.clientWidth)return;
    const state=rig.display(s);
    if(!state)return;
    v=state.view;fit(s,v);
    const {scene}=state;
    const report=measure(world,s,scene),rect=frameIn(v,s);
    const {goal,position,lens,timing}=report;
    const a=box.style;
    a.width=rect.w+"px";a.height=rect.h+"px";
    a.transform="translate3d("+rect.x+"px,"+rect.y+"px,0)";
    a.setProperty("--x-diameter",goal*rect.w+"px");
    box.dataset.center=position>=41?"yes":"no";
    box.dataset.fit=lens>=21?"yes":"no";
    box.dataset.ready=report.grade>=3?"yes":"no";
    for(const [i,n] of [position,lens,timing].entries()){
      get("gauge-"+i).dataset.hit=n>=[41,21,21][i]?"yes":"no";
    }
    write("hint",report.hint);
    const scale=(s.zoom/100).toFixed(2)+"×";
    write("mag",scale);get("zoom").value=String(s.zoom);get("zoom").setAttribute("aria-valuetext",scale);
    get("time").value=String(Math.round(s.u*1000));
    get("time").setAttribute("aria-valuetext",Math.round((s.u+1)*50)+"% · "+(timing>=21?"촬영 적기":s.u<0?"목표 시각 전":"목표 시각 후"));
    get("time").parentElement.classList.toggle("hit",timing>=21);
  }
  function tick(t){
    raf=0;
    if(!live||document.hidden)return;
    const delta=last?(t-last)/1000:0;
    if(playing&&delta>.7){progress(false);return}
    if(playing&&last&&delta<1/38){run();return}
    if(playing){
      last=t;s.u=Math.min(1,s.u+Math.min(.12,delta)*2/lengthOf(world.shots[s.index],world.plan));
      if(s.u===1)progress(false);
    }
    frame();
    if(playing)run();
  }
  function progress(on){
    playing=on;last=0;
    if(playing&&s.u>=.999)s.u=-1;
    const label=playing?"일시 정지":s.u===1?"다시 재생":"재생";
    const b=get("rolling");
    b.innerHTML=icon(playing?"pause":"play");
    b.title=label;b.setAttribute("aria-label",label);
    dialog.dataset.play=playing?"yes":"no";
    if(live)run();
  }
  function reset(){
    for(const k of points.keys())if(screen.hasPointerCapture(k))screen.releasePointerCapture(k);
    points.clear();pinch=null;screen.classList.remove("held");
  }
  function exit(quiet=false){
    if(!live)return;
    reset();live=false;lease++;playing=false;last=0;
    cancelAnimationFrame(raf);raf=0;v=null;
    if(dialog.open)dialog.close();
    get("berth").append(get("window"));screen.hidden=true;
    document.body.classList.remove("x-active");
    if(!quiet)onExit();
  }
  function setSound(on){
    silent=!sound.enable(on);
    toggle("sound",!silent);
    if(silent&&on)tease("이 환경에서 소리를 재생할 수 없어요.");
  }
  function start(next,settings,paused=false){
    if(live)exit(true);
    world=next;live=true;lease++;
    s={...settings};up=0;
    const shot=world.shots[s.index];
    write("action",(s.index+1)+" / 3 · "+(shot.station?.name||"풍경"));
    write("scene",world.plan.label+" · "+labelFor(s));
    write("measure",shot.wind?shot.station.wind:"지형 단면");
    write("indicator",shot.wind?"체감 "+shot.station.chill:shot.km.toFixed(1)+"km");
    write("use",reduced.matches?"시간 막대를 움직이고 기체를 눌러서 초점을 잡으세요.":"비행기를 누르고 시간 막대가 중앙에 올 때 찍으세요.");
    screen.hidden=false;
    get("sensor").append(get("window"));
    document.body.classList.add("x-active");
    dialog.showModal();screen.focus({preventScroll:true});
    toggle("sound",!silent);
    progress(!(paused||reduced.matches));
    frame();
    run();
  }
  function fire(){
    if(!live||!v||up)return;
    progress(false);
    fit(s,v);
    sound.play("click");
    const data=rounded(s),id=lease;
    up=1;
    const flash=get("flash");
    if(!reduced.matches)flash.animate([{opacity:.64},{opacity:0}],{duration:150,easing:"ease-out"});
    setTimeout(()=>{
      if(!live||lease!==id)return;
      exit(true);
      onPhoto(data);
    },reduced.matches?0:112);
  }
  function move(x,y){
    if(!v||up)return;
    s.x=(x-v.w*.5)/v.measure;
    s.y=(y-v.h*.5)/v.measure;
    fit(s,v);run();
  }
  function mag(zoom){
    if(!v||up)return;
    s.zoom=Math.round(limit(zoom,100,200));fit(s,v);run();
  }
  function sharp(){
    if(!v||up)return;
    focus(world,s);fit(s,v);
    sound.play("focus");run();
  }
  function seek(u){
    if(!v||up)return;
    progress(false);s.u=limit(u,-1,1);run();
  }
  function span(){
    const [a,b]=points.values();
    return Math.hypot(a.x-b.x,a.y-b.y);
  }
  function zoomAtCenter(){
    if(points.size!==2)return;
    const [a,b]=points.values();
    mag(pinch.zoom*span()/pinch.distance);
    move((a.x+b.x)/2,(a.y+b.y)/2);
  }
  screen.addEventListener("pointerdown",event=>{
    if(event.button!==0||!live||!v||up||points.size>=2)return;
    screen.focus({preventScroll:true});screen.setPointerCapture(event.pointerId);
    screen.classList.add("held");
    const box=screen.getBoundingClientRect();
    const x=event.clientX-box.left,y=event.clientY-box.top;
    points.set(event.pointerId,{x,y});
    if(points.size===1)move(x,y);
    else{pinch={zoom:s.zoom,distance:Math.max(1,span())};zoomAtCenter()}
  });
  screen.addEventListener("pointermove",event=>{
    if(!live||!points.has(event.pointerId)||!v||up)return;
    const p=points.get(event.pointerId);
    const rect=screen.getBoundingClientRect();
    p.x=event.clientX-rect.left;p.y=event.clientY-rect.top;
    if(pinch){zoomAtCenter();return}
    move(p.x,p.y);
  });
  for(const type of ["pointerup","pointercancel","lostpointercapture"])screen.addEventListener(type,event=>{
    points.delete(event.pointerId);
    if(!points.size){pinch=null;screen.classList.remove("held")}
  });
  get("time").oninput=e=>seek(+e.target.value/1000);
  get("zoom").oninput=e=>mag(+e.target.value);
  get("center").onclick=sharp;
  get("sound").onclick=()=>setSound(silent);
  get("cue").onclick=()=>{if(up)return;s.u=-1;progress(true)};
  get("rolling").onclick=()=>{if(!up)progress(!playing)};
  get("fire").onclick=fire;
  get("leave").onclick=()=>exit();
  dialog.addEventListener("cancel",e=>{e.preventDefault();exit()});
  dialog.addEventListener("keydown",e=>{
    if(!live||!v||e.metaKey||e.ctrlKey||e.altKey||up)return;
    const step=e.shiftKey?.038:.011;
    const input=e.target.matches("input"),button=e.target.closest("button");
    const key=e.key;
    if(key==="+"||key==="=")mag(s.zoom+3);
    else if(key==="-")mag(s.zoom-3);
    else if(key==="0")seek(0);
    else if(key.toLowerCase()==="f"){if(!e.repeat)sharp()}
    else if(key.toLowerCase()==="p"){if(!e.repeat)progress(!playing)}
    else if(key===" "&&!button||key==="Enter"&&!button&&!input)fire();
    else if(!input&&["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(key)){
      if(key==="ArrowUp")s.y-=step;
      if(key==="ArrowDown")s.y+=step;
      if(key==="ArrowLeft")s.x-=step;
      if(key==="ArrowRight")s.x+=step;
      fit(s,v);run();
    }else return;
    e.preventDefault();
  });
  const resize=new ResizeObserver(()=>{if(live)run()});
  resize.observe(get("sensor"));
  return {start,exit,active:()=>live,pause:()=>{if(live)progress(false)},sound,refresh:next=>{if(next)world=next;run()}};
}
