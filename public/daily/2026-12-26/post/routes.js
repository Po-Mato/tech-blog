import {available} from "../chill.js";
import {descent,settings,radius} from "./fall.js";

// The order of legs and the six release choices are part of a shared challenge.
// Keep route numbers stable. Only pairs with complete readings on both days qualify.
export const routes=[
  ["첫 출근","대관령의 아침부터 제주 고산의 오후까지",100,7,108,12,185,15],
  ["얼어붙은 출근길","수도권 세 지점의 아침 7시",119,7,108,7,112,7],
  ["눈 뜬 골짜기","전날엔 세 곳 모두 정온이었어요",101,7,212,7,104,7],
  ["고갯마루","체감온도가 영하 17도 아래인 세 곳",135,7,273,7,100,19],
  ["도시 횡단","점심 무렵 세 도시의 바람",133,11,143,12,159,13],
  ["항구의 새벽","새벽 3시 동해안에서 서해안으로",152,3,168,3,165,3],
  ["제주 한 바퀴","제주 동쪽의 아침부터 서쪽의 밤까지",188,6,189,13,185,20],
  ["저녁 특급","해가 진 뒤 풍속이 줄어든 서해안",112,19,129,19,140,21],
  ["바람이 돌아선 날","전남 세 곳의 풍향이 180도 바뀌었어요",261,11,260,14,252,16],
  ["섬으로 가는 편지","세 섬의 저녁 배송",169,18,115,19,102,22],
  ["새벽 첫차","새벽 5시의 북서풍과 서북서풍",165,5,184,5,185,5],
  ["고산 결승전","한 지점에서 자정부터 오전까지",185,0,185,4,185,9]
].map(([title,story,a,h,b,i,c,j],k)=>({
  tag:String(k+1),number:k+1,title,story,pairs:[[a,h],[b,i],[c,j]]
}));
export const usable=(station,h)=>available(station?.prev[h])&&available(station?.now[h]);
export const usableTimes=s=>s.now.flatMap((_,h)=>usable(s,h)?[h]:[]);
export const custom=pairs=>(pairs.length===1?"s/":"r/")+pairs.flat().join("/");
export const address=tag=>"#post/"+tag;
export const task=(id,hour)=>address(custom([[id,hour]]));
export const brief=route=>route.number?route.number+"번 · "+route.title:route.title;
export const maxTicks=radius*4;
export const both=2;

export function select(stations,tag){
  if(typeof tag!=="string"||tag.length>24)return null;
  const tour=routes.find(r=>r.tag===tag);
  if(tour)return tour;
  const type=tag.slice(0,2);
  if((type!=="s/"&&type!=="r/")||!/^[sr]\/\d+(?:\/\d+)+$/.test(tag))return null;
  const parts=tag.slice(2).split("/").map(Number);
  if(parts.length!==(type==="s/"?2:6))return null;
  const pairs=parts.flatMap((v,n)=>n%2?[]:[[v,parts[n+1]]]);
  if(custom(pairs)!==tag||pairs.some(([id,h])=>!usable(stations.find(s=>s.id===id),h)))return null;
  return {tag,number:0,title:type==="s/"?"한 곳 배송":"나의 배송길",story:"같은 시각의 두 바람",pairs};
}
export function parcel(station,hour){
  if(!usable(station,hour))return null;
  const prev=station.prev[hour],now=station.now[hour];
  const options=settings.map((s,m)=>({...s,a:descent(prev,m),b:descent(now,m)}));
  const key=(station.id+hour+1)%3;
  const {x,z,gx,gz}=options[key].b;
  const ring={x:Math.round((gx-x)*100)/100,z:Math.round((gz-z)*100)/100};
  return {station,hour,prev,now,options,ring,key};
}
export function assemble(stations,tag){
  const choice=select(stations,tag);
  if(!choice)return null;
  const legs=choice.pairs.map(([id,h])=>parcel(stations.find(s=>s.id===id),h));
  return legs.every(Boolean)?{...choice,legs,max:100*legs.length}:null;
}

const span=2*maxTicks+1;
const check=n=>Number.isInteger(n)&&Math.abs(n)<=maxTicks;
export function permitted(input){
  return !!input&&check(input.x)&&check(input.z)&&input.x**2+input.z**2<=maxTicks**2&&
    Number.isInteger(input.mode)&&input.mode>=0&&input.mode<settings.length;
}
export function pack(inputs){
  if(!Array.isArray(inputs)||![2,6].includes(inputs.length)||!Array.from(inputs).every(permitted))return null;
  return inputs.map(({x,z,mode})=>
    ((mode*span+x+maxTicks)*span+z+maxTicks).toString(36).padStart(4,"0")).join("");
}
export function unpack(token,count){
  if(typeof token!=="string"||![2,6].includes(count)||token.length!==4*count||!/^[0-9a-z]+$/.test(token))return null;
  const inputs=Array.from({length:count},(_,n)=>{
    const value=parseInt(token.slice(4*n,4*n+4),36);
    return {z:value%span-maxTicks,x:Math.floor(value/span)%span-maxTicks,mode:Math.floor(value/span/span)};
  });
  return pack(inputs)===token?inputs:null;
}
// v1 encodes only a full player's release controls. Scores and landings are recomputed.
export function challenge(course,inputs){
  if(inputs?.length!==course.legs.length*both)return null;
  const token=pack(inputs);
  return token?address(course.tag)+"/v1/"+token:null;
}
export function decode(stations,hash){
  if(typeof hash!=="string"||hash.length>70)return null;
  if(hash==="#post"||hash==="#post/")hash=address("1");
  if(!hash.startsWith("#post/"))return null;
  const parts=hash.slice(6).split("/v1/");
  if(parts.length>2)return null;
  const course=assemble(stations,parts[0]);
  if(!course)return null;
  const inputs=parts.length===1?null:unpack(parts[1],course.legs.length*both);
  if(parts.length===2&&!inputs)return null;
  return {course,inputs};
}
