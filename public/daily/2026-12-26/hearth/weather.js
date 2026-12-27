import {time,display,windName,dayTitle} from "../model.js";
import {available} from "../chill.js";

// Input temperatures and wind speed are integers in tenths. Heat, power,
// requests and thresholds below are fictional board-game units.
export const names=["마을","온실","역"];
export const fullNames=["눈꽃 마을","유리 온실","기차역"];
export const order=[0,1,2];
export const letters=[
  ["야간 진료소","빵집의 첫 불","작은 도서관","저녁 식탁"],
  ["새싹 보호","화분 옮기기","겨울 딸기 수확","야간 물주기"],
  ["첫차 준비","아침 통근 열차","우편 열차 도착","막차 대기실"]
];
export const shiftDay=k=>k<24?"prev":"now";
export const clock=k=>dayTitle(shiftDay(k))+" "+time(k%24);
export const clockHour=k=>String(k%24).padStart(2,"0");
export function actual(station,k){
  if(!Number.isInteger(k)||k<0||k>=48)return null;
  const hour=k%24,day=shiftDay(k);
  const row=station[day][hour];
  if(!available(row))return null;
  const [air,feel,wind,dir]=row;
  return {air,feel,wind,dir,hour,day,k};
}
export function weatherText(v){
  return v?clock(v.k)+" · 기온 "+display(v.air,"°C")+" · 체감 "+display(v.feel,"°C")+" · "+windName(v.dir)+" "+display(v.wind,"m/s"):"기록 없음";
}
export function longest(station,from=24,count=24){
  let start=from,span=0,begin=from,best=0;
  for(let i=from;i<from+count;i++){
    if(!actual(station,i)){span=0;start=i+1;continue}
    if(++span>best){best=span;begin=start}
  }
  return {start:begin,count:best};
}
export function gaps(station,start,count){
  const missing=[];
  for(let k=start;k<start+count;k++)if(!actual(station,k))missing.push(k);
  return missing;
}
export const dayNumber=k=>k<24?25:26;
export function loadFor({air,feel,wind}){
  return [
    1+(air<0)+(air<=-90)+(air<=-150),
    1+(air<=20)+(air<=-60)+(wind>=60),
    1+(feel<=-50)+(feel<=-130)+(wind>=100)
  ];
}
export const turbines=wind=>(wind>=20)+(wind>=40)+(wind>=70);
export const busy=[
  0,0,1,1,2,2,2,2,2,1,1,1,0,1,2,1,0,2,2,0,0,0,2,0
];
export const sum=a=>a[0]+a[1]+a[2];
export function moment(weather,index,rules){
  const {hour}=weather;
  const wind=turbines(weather.wind);
  const demand=loadFor(weather);
  const who=busy[hour];
  // Track time within each shift, so a paired simulation keeps its
  // schedule, maintenance and equipment, changing only observations.
  let request=-1,notice="",off=-1;
  if(rules.requests&&(index+1)%3===0){
    request=who;
    demand[who]++;
    notice=letters[who][Math.floor(hour/6)];
  }
  if(rules.work&&(index+2)%4===0)off=(who+1+Math.floor(index/4))%3;
  return {...weather,windPower:wind,demand,total:sum(demand),request,notice,off};
}
export function moments(station,start,count,rules){
  const rows=[];
  for(let i=0;i<count;i++){
    const v=actual(station,start+i);
    if(!v)return null;
    rows.push(moment(v,i,rules));
  }
  return rows;
}
