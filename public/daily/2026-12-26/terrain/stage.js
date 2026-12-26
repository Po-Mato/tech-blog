import {get,icon,toggle} from "./panel.js";
import {initialView,rotate,cap,camera} from "./lens.js";
import {loadTerrain} from "./raster.js";
import {landscape} from "./section.js";
import {onPath,tilesFor} from "./mesh.js";
import {print} from "./overlay.js";
import {cpu} from "./cpu.js";

const changes={ArrowUp:[0,.09],ArrowDown:[0,-.09],ArrowRight:[.15,0],ArrowLeft:[-.15,0]};
export function stage({position,info,scrub,ready,pause,seekEnd}){
  const area=get("field"),slot=get("viewport"),marks=get("ink");
  const status=get("message"),redo=get("again");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let tr=null,renderer=null,mode="webgl",mesh,land,run=0,revision=0;
  let pose=initialView(),lines=true,spin=false,tour=false,built=false,busy=false,phase=0,previous=-1;
  let request=0,changed=false,visible=true;
  const pointers=new Map();
  const enabled=()=>built&&!document.hidden&&visible;
  function queue(){
    if(!request&&enabled())request=requestAnimationFrame(frame);
  }
  function redraw(){changed=true;queue()}
  function cancel(){
    if(request)cancelAnimationFrame(request);
    request=0;previous=-1;
  }
  function project(w,h){
    const t=position();
    const follow=cap((pose.zoom-1)/1.25,0,1);
    const [x,y]=onPath(mesh,land,t);
    return camera(pose,w,h,[x*follow,3+(y-3)*follow,0]);
  }
  function draw(){
    const w=area.clientWidth,h=area.clientHeight;
    if(!w||!h||!renderer||!mesh)return;
    const cam=project(w,h);
    const pixel=Math.min(2,window.devicePixelRatio||1,Math.sqrt(1800000/(w*h)));
    const data=info();
    try{
      renderer.render(mesh,cam,phase,data.hour,lines,pixel);
    }catch{
      if(mode==="webgl"){fallback();return}
      showError();return;
    }
    print(marks,mesh,land,cam,{...data,progress:position(),clock:phase,pixel});
    slot.dataset.rendered=mode;
  }
  function frame(t){
    request=0;
    if(!enabled())return;
    const delta=previous<0?0:Math.min(.09,(t-previous)/1000);
    if(!changed&&previous>=0&&delta<.03){queue();return}
    previous=t;
    if(spin)rotate(pose,delta*.31,0);
    if(tour){
      const raw=position()+delta/14;
      const next=raw>=.9995?1:raw;
      scrub(next);
      if(next>=1)walking(false);
    }
    phase+=delta;changed=false;draw();
    if(tour||spin)queue();else previous=-1;
  }
  function spinning(on){
    spin=on;toggle("spin",on);
    get("spin").innerHTML=icon(on?"pause":"orbit")+(on?"정지":"회전");
    get("spin").setAttribute("aria-label",on?"자동 회전 정지":"자동 회전");
    redraw();
  }
  function walking(on){
    if(!on&&tour)seekEnd();
    tour=on;toggle("walk",on);
    get("walk").innerHTML=icon(on?"pause":"play")+(on?" 단면 멈추기":" 단면 따라가기");
    redraw();
  }
  function stop(){
    if(spin)spinning(false);
    if(tour)walking(false);
  }
  function zoom(next){
    pose.zoom=cap(next,1,3.2);
    get("out").disabled=pose.zoom<=1;get("in").disabled=pose.zoom>=3.2;
    redraw();
  }
  function preset(id){
    stop();pose=initialView();
    if(id==="top"){pose.pitch=Math.PI/2-.0001;pose.yaw=0}
    if(id==="side"){pose.pitch=.21;pose.yaw=0}
    zoom(1);
  }
  for(const id of ["top","home","side"])get(id).onclick=()=>preset(id);
  get("in").onclick=()=>zoom(pose.zoom*1.32);
  get("out").onclick=()=>zoom(pose.zoom/1.32);
  get("spin").onclick=()=>{if(!spin)pause();spinning(!spin)};
  get("section").onclick=()=>{
    const shown=get("app").toggleAttribute("data-profile");
    get("section").setAttribute("aria-expanded",shown);
    if(!shown)walking(false);
  };
  get("walk").onclick=()=>{
    if(!tour){
      pause();
      const field=slot.getBoundingClientRect();
      const bottom=get("cut").getBoundingClientRect().bottom;
      if((field.top<0||bottom>innerHeight)&&bottom-field.top<=innerHeight+12)slot.scrollIntoView({block:"start",behavior:"instant"});
      if(position()>.98||position()===.5)scrub(0);
    }
    walking(!tour);
  };
  get("lines").onclick=()=>{lines=!lines;toggle("lines",lines);redraw()};
  toggle("lines",true);
  function resetDrag(){
    for(const k of pointers.keys())if(area.hasPointerCapture(k))area.releasePointerCapture(k);
    pointers.clear();area.classList.remove("pressed");
  }
  area.addEventListener("pointerdown",e=>{
    if(!built||e.button!==0||pointers.size>=2)return;
    area.focus({preventScroll:true});
    area.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    area.classList.add("pressed");spinning(false);
  });
  function gap(){
    const [a,b]=pointers.values();
    return Math.hypot(a[0]-b[0],a[1]-b[1]);
  }
  area.addEventListener("pointermove",e=>{
    const p=pointers.get(e.pointerId);
    if(!p)return;
    const dx=p[0]-e.clientX,dy=e.clientY-p[1];
    const span=pointers.size===2?gap():0;
    p[0]=e.clientX;p[1]=e.clientY;
    if(span>0){zoom(pose.zoom*gap()/span);return}
    rotate(pose,dx*4.3/area.clientWidth,dy*2.1/area.clientHeight);redraw();
  });
  for(const ev of ["lostpointercapture","pointerup","pointercancel"])area.addEventListener(ev,e=>{
    pointers.delete(e.pointerId);
    if(!pointers.size)area.classList.remove("pressed");
  });
  area.addEventListener("keydown",e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||!built)return;
    if(e.key==="Home")preset("home");
    else if(["+","=","-"].includes(e.key))zoom(pose.zoom*(e.key==="-"?1/1.32:1.32));
    else if(changes[e.key]){spinning(false);rotate(pose,...changes[e.key]);redraw()}
    else return;
    e.preventDefault();
  });
  function dispose(){
    const canvas=get("volume");
    canvas.removeEventListener("webglcontextlost",lost);
    try{renderer?.close()}catch{/* The driver may already be gone. */}
    renderer=null;
    const copy=canvas.cloneNode(false);
    copy.removeAttribute("width");copy.removeAttribute("height");
    canvas.replaceWith(copy);
  }
  function fallback(){
    dispose();
    mode="canvas";renderer=cpu(get("volume"));
    delete slot.dataset.rendered;redraw();
  }
  function lost(e){
    e.preventDefault();
    if(tr&&mode==="webgl")fallback();
  }
  async function rendererFor(id){
    if(renderer)return;
    const canvas=get("volume");
    try{
      if(typeof WebGL2RenderingContext==="undefined")return fallback();
      const {volume}=await import("./relief.js");
      if(id!==revision)return;
      renderer=volume(canvas);
      if(!renderer)return fallback();
      canvas.addEventListener("webglcontextlost",lost);
      mode="webgl";
    }catch{if(id===revision)fallback()}
  }
  function availability(on){
    built=on;
    for(const id of ["home","top","side","spin","walk","lines","in","out","card","progress"])get(id).disabled=!on;
    if(on)zoom(pose.zoom);
    area.tabIndex=on?0:-1;
    slot.classList.toggle("blank",!on);
    status.hidden=on;
    slot.setAttribute("aria-busy",busy);
  }
  function showError(){
    busy=false;stop();cancel();availability(false);
    status.querySelector("span").textContent="지형을 불러오지 못했어요. 두 지점의 관측값은 계속 볼 수 있어요.";
    redo.hidden=false;delete slot.dataset.rendered;ready(null,"error");
  }
  async function load(track,force=false){
    if(!force&&tr?.left===track.left&&tr?.right===track.right&&(busy||built)){
      redraw();return;
    }
    stop();cancel();resetDrag();
    const id=++revision;
    tr=track;busy=true;availability(false);delete slot.dataset.rendered;
    pose=initialView();
    status.querySelector("span").textContent="지형을 그리는 중";redo.hidden=true;
    ready(null,"loading");
    try{
      const [read]=await Promise.all([loadTerrain(tr),rendererFor(id)]);
      if(id!==revision)return;
      const quality=mode==="canvas"?0:area.clientWidth>560?2:1;
      land=landscape(tr,read,quality);
      mesh=tilesFor(land);
      busy=false;availability(true);ready(land,"ready");
      redraw();
    }catch{if(id===revision)showError()}
  }
  redo.onclick=()=>load(tr,true);
  const resize=new ResizeObserver(redraw);
  const observer=new IntersectionObserver(entries=>{
    visible=entries.at(-1).isIntersecting;
    if(visible)redraw();else{stop();cancel()}
  });
  function motion(){if(reduced.matches)stop()}
  function open(){
    if(run)return;
    run=1;visible=true;
    resize.observe(area);observer.observe(get("app"));
    reduced.addEventListener("change",motion);
    get("spin").setAttribute("aria-pressed","false");toggle("walk",false);
    document.fonts.ready.then(redraw);
  }
  function close(){
    run=0;revision++;built=false;busy=false;tr=null;
    resetDrag();stop();cancel();dispose();mesh=land=null;
    reduced.removeEventListener("change",motion);
    resize.disconnect();observer.disconnect();
    delete slot.dataset.rendered;
  }
  return {open,close,load,redraw,stop,walking,reset:()=>preset("home"),packet:()=>({mesh,land,pose:{...pose},lines})};
}
