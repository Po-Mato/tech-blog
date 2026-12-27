import {available} from "../chill.js";
import {windVector} from "../model.js";

export const radius=28,altitude=16,ringHeight=8;
export const settings=[
  {name:"천천히",lag:.2,drag:.38,scale:1},
  {name:"보통",lag:.72,drag:.207,scale:.88},
  {name:"빠르게",lag:1.18,drag:.116,scale:.74}
];
const dt=1/120;
const clip=t=>Math.min(1,Math.max(0,t));
const ease=t=>t*t*(3-2*t);
const cm=n=>Math.round(n*100)/100||0;
const interpolate=(x,y,t)=>x+(y-x)*t;
const reach=(a,b,q)=>interpolate(a.d,b.d,q);

// Ground wind is a single hourly observation, not a vertical profile.
// In this toy field wind is scaled to 32% so a whole drop fits on screen.
// Drag changes with a simple temperature-dependent density ratio at fixed
// pressure. Chute sizes, deployment times, payload and heights are fiction.
export function descent(row,mode){
  if(!available(row)||!Number.isInteger(mode)||mode<0||mode>=settings.length)return null;
  const [temp,,speed,direction]=row;
  const {lag,drag}=settings[mode];
  const [east,south]=windVector(direction);
  const wind=direction===16?0:speed*.032;
  const rho=273.15/(273.15+temp/10);
  const fall=(v,opening)=>9.81-(.012+(drag-.012)*opening)*rho*v*v;
  const side=(u,opening)=>(wind-u)*(.055+opening*(1.55+2.25*drag));
  let h=altitude,d=0,v=0,u=0,stamp=null;
  const points=[{h,d,v,u,open:0}];
  for(let i=1;i<=720;i++){
    const open=ease(clip((i*dt-lag)/.34));
    const prior=points.at(-1);
    const middle=ease(clip(((i-.5)*dt-lag)/.34));
    // Center the acceleration within each step, particularly while
    // the canopy opens and drag changes by an order of magnitude.
    const vm=v+fall(v,prior.open)*dt*.5,um=u+side(u,prior.open)*dt*.5;
    v+=fall(vm,middle)*dt;u+=side(um,middle)*dt;
    h-=(v+prior.v)*.5*dt;d+=(u+prior.u)*.5*dt;
    const next={h,d,v,u,open};
    points.push(next);
    if(stamp==null&&h<=ringHeight){
      stamp=reach(prior,next,(prior.h-ringHeight)/(prior.h-h));
    }
    if(h<=0){
      const q=prior.h/(prior.h-h);
      const duration=(i-1+q)*dt;
      const drift=reach(prior,next,q);
      return {mode,points,duration,drift,wind,east,south,
        x:cm(east*drift),z:cm(south*drift),gx:cm(east*stamp),gz:cm(south*stamp)};
    }
  }
  throw new RangeError("Parcel did not land");
}

export function sample(curve,second){
  const t=clip(second/curve.duration);
  const at=t*curve.duration/dt;
  const i=Math.min(Math.floor(at),curve.points.length-2);
  const a=curve.points[i],b=curve.points[i+1];
  const q=clip(at-i),d=reach(a,b,q);
  return {x:t===1?curve.x:curve.east*d,z:t===1?curve.z:curve.south*d,
    h:t===1?0:Math.max(0,interpolate(a.h,b.h,q)),
    v:interpolate(a.v,b.v,q),u:interpolate(a.u,b.u,q),open:interpolate(a.open,b.open,q)};
}
