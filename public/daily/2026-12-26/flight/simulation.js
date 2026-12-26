import {limit,lerp} from "../paint.js";
import {goalMet,position,keyFor} from "./course.js";

// Meters and seconds in the fictional course. A plane flies north (+forward).
// All collisions are evaluated on the center of the plane at the gate crossing.
export const STEP=1/90;
export const TRACE_SPACING=2.5;
export const FOCUS_DURATION=2.75;
const AXIS=1;
const norm=val=>limit(val,-AXIS,AXIS);
export function begin(course,{practice=false}={}){
  if(!course.weather)throw new Error("Missing observation");
  return {
    course,practice,time:0,elapsed:0,distance:0,speed:course.velocity,
    x:0,y:0,vx:0,vy:0,bank:0,pitch:0,wind:course.weather.drift,
    next:0,threat:0,score:0,center:0,heat:0,caught:0,hits:0,
    energy:100,chain:0,bestChain:0,focus:100,boost:0,guard:false,
    flash:0,freeze:0,combo:0,uses:0,rescues:0,
    status:"flying",signals:[],results:[],trace:[0,0]
  };
}
export function pulse(run){
  if(run.status!=="flying"||run.boost>0||run.focus<100)return false;
  run.focus=0;run.boost=FOCUS_DURATION;run.guard=true;run.uses++;
  run.signals.push({type:"pulse"});
  return true;
}
function approach(input,position,axis){
  if(input.aim)return limit((input.aim[axis]-position)*8.9,-2.92,2.92);
  return norm(input[axis]||0)*2.03;
}
function pass(r,g,delta,elapsed,dt,isStorm){
  const k=limit((g.at-r.distance)/delta),[x,y]=position(g,r.time+elapsed*k);
  const a=lerp(r.x,r.nx,k),b=lerp(r.y,r.ny,k);
  const u=(a-x)/g.rx,v=(b-y)/g.ry,dist=u*u+v*v;
  // Keep the crossing time and normalized offsets for the debrief only.
  const at=r.elapsed-dt*(1-k);
  if(isStorm){
    if(dist>1||r.freeze>0)return;
    if(r.guard){
      r.guard=false;r.signals.push({type:"shield",x,y,at,num:g.num});return;
    }
    r.hits++;r.freeze=.93;r.chain=0;r.combo=0;
    r.energy-=r.practice?6:16;
    r.signals.push({type:"hit",x,y,at,num:g.num});
    return;
  }
  const centered=dist<=.385**2;
  const good=dist<=(r.practice?1.35:1.055)**2;
  if(!good){
    r.chain=0;r.combo=0;
    r.results.push(0);
    r.signals.push({type:"miss",x,y,at,u,v,heat:g.heat,num:g.num});
    return;
  }
  r.caught++;r.chain++;
  r.bestChain=Math.max(r.bestChain,r.chain);
  if(centered)r.center++;
  if(g.heat)r.heat++;
  r.energy=limit(r.energy+(g.heat?18:2.85)+(centered?1.24:0),0,100);
  r.focus=Math.min(100,r.focus+(centered?17:9)+(g.heat?7:0));
  const value=(centered?230:125)+Math.min(12,r.chain-1)*18+(g.heat?75:0);
  r.score+=value;r.flash=.5;r.combo=1;
  r.results.push(centered?2:1);
  r.signals.push({type:"gate",x,y,at,u,v,heat:g.heat,centered,value,chain:r.chain,num:g.num});
}
export function results(r){
  const {course:c}=r;
  const reached=r.status==="landed",clear=reached&&r.caught>=c.need;
  const goals=[clear,goalMet(c.ref.goal,r),r.caught>=c.gold];
  const stars=clear?goals.filter(Boolean).length:0;
  const bonus=clear?Math.round(r.energy)*5+r.bestChain*24+stars*300:0;
  return {key:keyFor(c),score:r.score+bonus,bonus,clear,reached,goals,stars};
}
export function windAt(course,time){
  const {weather:w,seed,pressure}=course;
  const variation=.16*Math.sin(.78*time+seed)+.104*Math.sin(2.78*time-seed);
  return w.drift*(1+variation*(.7+pressure*.8));
}
export function advance(r,input={},dt=STEP){
  if(r.status!=="flying")return;
  if(!Number.isFinite(dt)||dt<=0||dt>.05)throw new RangeError("Use small time steps");
  const c=r.course;
  const slow=r.boost>0;
  const k=(slow?.46:1)*(r.practice?.78:1);
  const elapsed=dt*k;
  const distance=c.velocity*elapsed;
  r.elapsed+=dt;
  r.speed=c.velocity*k;
  r.boost=Math.max(0,r.boost-dt);
  if(!r.boost)r.guard=false;
  r.freeze=Math.max(0,r.freeze-dt);
  r.flash=Math.max(0,r.flash-dt);r.combo=Math.max(0,r.combo-dt*.75);
  const oldCharge=r.focus;
  r.focus=Math.min(100,r.focus+elapsed*(r.practice?12:2.64));
  r.wind=windAt(c,r.time)*(r.practice?.52:1)*(slow?.16:1);
  let targetX=approach(input,r.x,"x"),targetY=approach(input,r.y,"y");
  const mag=Math.hypot(targetX,targetY);
  if(mag>2.82){targetX*=2.82/mag;targetY*=2.82/mag}
  const response=1-Math.exp(-dt*(input.aim?15.9:12.5));
  r.vx=lerp(r.vx,targetX+r.wind,response);
  r.vy=lerp(r.vy,targetY,response);
  r.nx=norm(r.x+r.vx*dt);r.ny=norm(r.y+r.vy*dt);
  if(Math.abs(r.nx)===1)r.vx=0;
  if(Math.abs(r.ny)===1)r.vy=0;
  r.bank=lerp(r.bank,limit(-r.vx*.22-r.wind*.17,-.65,.65),1-Math.exp(-dt*6.7));
  r.pitch=lerp(r.pitch,limit(r.vy*.122,-.33,.33),1-Math.exp(-dt*8.6));
  r.energy-=elapsed*(.807+.6*c.pressure+1.47*c.weather.chill)*(r.practice?.64:1);
  while(c.rings[r.next]?.at<=r.distance+distance)pass(r,c.rings[r.next++],distance,elapsed,dt,false);
  while(c.hazards[r.threat]?.at<=r.distance+distance)pass(r,c.hazards[r.threat++],distance,elapsed,dt,true);
  if(oldCharge<100&&r.focus>=100)r.signals.push({type:"ready"});
  const sample=r.trace.length*.5*TRACE_SPACING;
  if(r.distance+distance>=sample){
    const u=limit((sample-r.distance)/distance);
    r.trace.push(lerp(r.x,r.nx,u),lerp(r.y,r.ny,u));
  }
  r.time+=elapsed;r.distance=Math.min(c.length,r.distance+distance);
  r.x=r.nx;r.y=r.ny;
  if(r.energy<=0){
    if(r.practice){r.energy=50;r.rescues++;r.signals.push({type:"restore"})}
    else{r.energy=0;r.status="cold"}
  }
  if(r.status==="flying"&&r.distance>=c.length)r.status="landed";
}
export function stepFrame(run,input,seconds){
  // Never skip gates or simulate a long catch-up after the browser was backgrounded.
  const max=Math.min(seconds,.09);
  let left=max;
  while(left>.000001){
    const dt=Math.min(left,STEP);advance(run,input,dt);left-=dt;
  }
}
export function packed(trace){
  let s="";
  for(const n of trace)s+=String.fromCharCode(Math.round((norm(n)+1)*60)+65);
  return s;
}
export function previousPoint(trace,distance){
  if(!trace)return null;
  const a=distance/TRACE_SPACING,index=Math.floor(a)*2;
  if(index+1>=trace.length)return null;
  const read=n=>((trace.charCodeAt(n)-65)/60-1);
  const pt=i=>lerp(read(i),read(i+2<trace.length?i+2:i),a%1);
  return {x:pt(index),y:pt(index+1)};
}
export function aimForNext(run){
  const g=run.course.rings[run.next];
  if(!g)return {x:0,y:0};
  const [x,y]=position(g,g.at/run.course.velocity);
  return {x,y};
}
