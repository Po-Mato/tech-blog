import {defaultState} from "./model.js";

// Temperature (°C) and wind (m/s) use integer tenths, just like the observations.
export const airLimits=[-250,150];
export const speedLimits=[0,300];
export const presets=[
  {id:100,hour:7,day:"now",label:"가장 낮은 체감온도"},
  {id:185,hour:15,day:"now",label:"영상에서도 영하처럼"},
  {id:100,hour:19,day:"now",label:"기온과 체감의 최대 차이"},
  {id:115,hour:15,day:"now",label:"눈 쌓인 섬의 바람"},
];
export const applies=(air,speed)=>air<=100&&speed*0.36>4.8;
export function chill(air,speed){
  if(!Number.isFinite(air)||!Number.isFinite(speed)||speed<0)return null;
  if(!applies(air,speed))return air;
  const c=air/10,power=(speed*0.36)**0.16;
  const raw=13.12+0.6215*c-11.37*power+0.3965*c*power;
  const n=Math.min(air,Math.round(raw*10));
  return n===0?0:n;
}
export const cap=(n,[min,max])=>Math.max(min,Math.min(n,max));
const valid=(n,limits)=>Number.isInteger(n)&&cap(n,limits)===n;
export function available(row){
  return !!row&&row.length===4&&row.every(Number.isFinite);
}
export function nearestReading(s,day,hour){
  // Earlier hour wins when two real readings are equally close. Never patch the row.
  const list=s[day];
  for(let offset=0;offset<list.length;offset++){
    for(const h of [hour-offset,hour+offset])if(available(list[h]))return h;
  }
  return null;
}
export function measured(stations,{id,hour,day}){
  const station=stations.find(s=>s.id===id);
  const row=station[day][hour];
  return {id,hour,day,air:row?.[0]??null,speed:row?.[2]??null};
}
export function parseLab(hash,stations,start=defaultState){
  const found=/^#lab\/(\d{2,3})\/(25|26)\/(\d{1,2})(?:\/(-?\d{1,3})\/(\d{1,3}))?$/.exec(hash);
  if(!found||!stations.some(s=>s.id===+found[1])||Number(found[3])>=24)return measured(stations,start);
  const state=measured(stations,{id:+found[1],day:found[2]==="26"?"now":"prev",hour:+found[3]});
  if(state.speed!=null&&valid(+found[4],airLimits)&&valid(+found[5],speedLimits)){
    state.air=+found[4];state.speed=+found[5];
  }
  return state;
}
export function labLink({id,hour,day,air,speed}){
  const base="#lab/"+id+"/"+(day==="prev"?"25":"26")+"/"+hour;
  return valid(air,airLimits)&&valid(speed,speedLimits)?base+"/"+air+"/"+speed:base;
}
export function windSamples(air,speeds=[0,14,20,30,40,50,60,80,100,125,150,175,200,225,250,275,300]){
  return speeds.map(v=>[v,chill(air,v)]);
}
export function coolingAt(air,speed){
  const feels=chill(air,speed);
  return feels==null?null:air-feels;
}
export function deltaPhrase(delta){
  if(!Number.isFinite(delta))return "비교할 기록이 없어요";
  if(delta===0)return "같아요";
  return (Math.abs(delta)/10).toFixed(1)+"°C "+(delta<0?"낮아요":"높아요");
}
