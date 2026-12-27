import {permitted,maxTicks,both} from "./routes.js";

export const bull=50,eye=115;
const cm=value=>Math.round(100*value)||0;
const position=(x,z)=>({x:cm(x),z:cm(z)});
const distance=({x,z})=>Math.round(Math.hypot(x,z));
const clamp=(a,b,x)=>Math.max(a,Math.min(b,x));
const better=(a,b)=>b.points>a.points||b.points===a.points&&b.error<a.error?b:a;

export function spot(x,z,mode){
  if(!Number.isFinite(x)||!Number.isFinite(z))return null;
  const s=Math.hypot(x,z);
  const scale=s>maxTicks?maxTicks/s:1;
  x=Math.round(x*scale)||0;z=Math.round(z*scale)||0;
  if(x*x+z*z>maxTicks**2){
    if(Math.abs(x)>=Math.abs(z))x-=Math.sign(x);else z-=Math.sign(z);
  }
  return {mode,x,z};
}
export function start(leg,mode=0,day="a"){
  const {x,z}=leg.options[mode][day];
  return spot(-4*x,-4*z,mode);
}
export function throwAt(leg,input){
  if(!permitted(input))return null;
  const {x,z,mode}=input;
  const {a,b}=leg.options[mode];
  const prev=position(x/4+a.x,z/4+a.z);
  const now=position(x/4+b.x,z/4+b.z);
  const gate=position(x/4+b.gx-leg.ring.x,z/4+b.gz-leg.ring.z);
  const change={x:now.x-prev.x,z:now.z-prev.z};
  const shift=distance(change),old=distance(prev);
  const error=distance(now),miss=distance(gate);
  const stamp=miss<=eye;
  const ground=clamp(0,80,80-Math.ceil((error-bull)/12.5));
  return {input:{mode,x,z},prev,now,gate,change,shift,old,error,miss,stamp,ground,points:ground+(stamp?20:0)};
}
// A partial total is useful after the first attempt. Every completed leg keeps
// exactly one throw. The tie-break is the sum of those throws' distances in cm.
export function tally(course,inputs){
  if(!Array.isArray(inputs)||inputs.length>both*course.legs.length||!Array.from(inputs).every(permitted))return null;
  const throws=inputs.map((input,i)=>throwAt(course.legs[Math.floor(i/both)],input));
  const best=[];
  for(let i=0;i<throws.length;i+=both){
    best.push(throws[i+1]?better(throws[i],throws[i+1]):throws[i]);
  }
  const sum=field=>best.reduce((n,r)=>n+Number(r[field]),0);
  return {throws,best,score:sum("points"),error:sum("error"),stamps:sum("stamp"),done:throws.length===course.legs.length*both};
}
export function lead(a,b){
  if(!a.done||!b.done)return null;
  return Math.sign(a.score-b.score||b.error-a.error)||0;
}
export function rank(score,max){
  const q=score/max;
  return q===1?"황금 우표":q>=.9?"특급 배달":q>=.75?"정시 도착":q>=.5?"겨울 우편":"첫 소포";
}
