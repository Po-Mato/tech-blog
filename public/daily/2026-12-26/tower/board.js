import {draw,limit,random} from "../paint.js";
import {elevation} from "../elevation.js";
import {windVector} from "../model.js";
import {visited} from "./planner.js";
import {background,lighting} from "./land.js";
import {positions} from "./layout.js";
import {curve,arc,flightTime} from "./route.js";
import {place} from "./landmarks.js";
import {aircraftFrame,radio} from "./plane.js";

function fit(canvas,w,h){
  const ratio=limit(devicePixelRatio,1.5,2);
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  const c=canvas.getContext("2d");
  c.scale(canvas.width/w,canvas.height/h);
  return draw(c);
}

export function paintMap(d,frame,grid,board,state,choice=null){
  const hour=board.start+state.step;
  const night=lighting(hour)==="dark";
  background(d,frame,hour,grid);
  for(const step of state.path)arc(d,curve(frame,step.from,step.to),false);
  let route=null;
  if(choice){
    route=curve(frame,state.at,choice.to);
    arc(d,route,true);
  }
  for(const p of frame.points){
    place(d,p,frame,p.index===state.at,p.index===choice?.to,visited(state,p.index),night);
  }
  return route;
}

const rand=random(1226),flurries=Array.from({length:81},()=>[rand(),rand(),rand(),rand()]);
function stream(d,frame,point,weather,t){
  const {speed,dir}=weather;
  if(dir===16||speed<5)return;
  const [dx,dy]=windVector(dir),strength=limit(speed/175);
  const count=Math.ceil(strength*37+10)*(frame.wide?2:1);
  for(let i=0;i<Math.min(flurries.length,count);i++){
    const [a,b,k,p]=flurries[i];
    const step=(t*(.28+strength*.61)+p)%1;
    const advect=(step-.5)*(70+strength*60);
    const x=a*frame.w+dx*advect,y=b*frame.h+dy*advect;
    if(frame.points.some(m=>Math.abs(m.x-x)<frame.dx*.48&&Math.abs(m.y-y)<frame.dy*.48))continue;
    const distance=Math.hypot(point.x-x,point.y-y);
    d.c.globalAlpha=(.09+(1-limit(distance/frame.w))*.28)*Math.sin(step*Math.PI);
    const len=4+k*(6+strength*15);
    d.line("#d6faff",1.3,x,y,x+dx*len,y+dy*len);
    d.ellipse(x+dx*len,y+dy*len,1.4,1.4,"#f1ffff");
  }
  d.c.globalAlpha=1;
}

export function chartMap(container,locate){
  const base=container.querySelector("[data-land]"),top=container.querySelector("[data-flight]");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let grid=null,frame=null,d=null,route=null,board=null,state=null,pick=null;
  let moving=null,raf=0,last=0,visible=true,active=false,frozen=false;

  function drawAir(t){
    if(!d)return;
    d.c.clearRect(0,0,frame.w,frame.h);
    if(!route)return;
    const elapsed=moving?limit((t-moving.at)/moving.duration):null;
    const point=frame.points[pick.to];
    if(!reduced.matches)stream(d,frame,point,pick.item,t/1000);
    radio(d,point,t/1000,reduced.matches);
    aircraftFrame(d,frame,route,t/1000,elapsed,pick.enabled,reduced.matches);
  }
  function halt(){
    cancelAnimationFrame(raf);raf=0;
  }
  function schedule(){
    if(raf||!active||!route||document.hidden||frozen||!visible||reduced.matches)return;
    raf=requestAnimationFrame(loop);
  }
  function loop(t){
    raf=0;
    if(moving||t-last>=40){drawAir(t);last=t}
    if(moving&&t>=moving.at+moving.duration)finish();
    else schedule();
  }
  function paint(){
    if(!active||!container.clientWidth||!container.clientHeight)return;
    const w=container.clientWidth,h=container.clientHeight;
    if(frame?.w!==w||frame?.h!==h){
      frame=positions(board.nodes,w,h);
      d=fit(top,w,h);
      locate(frame);
    }
    route=paintMap(fit(base,w,h),frame,grid,board,state,pick);
    drawAir(performance.now());
    schedule();
  }
  function finish(arrive=true){
    if(!moving)return;
    const job=moving;moving=null;
    halt();job.resolve(arrive);
  }
  function travel(){
    if(!active||!route||moving)return Promise.resolve(false);
    if(reduced.matches||!visible||document.hidden)return Promise.resolve(true);
    return new Promise(resolve=>{
      moving={at:performance.now(),duration:flightTime(route),resolve};
      schedule();
    });
  }
  function show(nextBoard,nextState,choice){
    if(board!==nextBoard)frame=null;
    active=true;board=nextBoard;state=nextState;pick=choice;
    paint();
  }
  function freeze(on){
    frozen=on;
    if(on){finish();halt()}else schedule();
  }
  function close(){
    active=false;finish(false);halt();frame=null;
  }
  new ResizeObserver(paint).observe(container);
  new IntersectionObserver(items=>{
    visible=items.at(-1).isIntersecting;
    if(!visible){finish();halt()}else schedule();
  }).observe(container);
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){finish();halt()}else schedule();
  });
  reduced.addEventListener("change",()=>{finish();halt();paint()});
  elevation().then(data=>{
    grid=data;container.dataset.relief=grid?"height":"outline";paint();
  });
  return {show,travel,finish,close,freeze,grid:()=>grid};
}
