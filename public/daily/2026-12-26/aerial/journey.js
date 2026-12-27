import {time,display,windName,dayTitle,windVector} from "../model.js";
import {transect} from "../terrain/geo.js";
import {routes,routeIndex,link as sectionLink} from "../terrain/routes.js";
import {limit} from "../paint.js";

// Every featured flight uses two simultaneous KST readings. Scenery has
// a hand-chosen winter palette. Do not attribute the colours to the KMA.
export const stories=[
  ["고갯마루의 첫빛","동쪽으로 낮아지는 산줄기",1,"ridge",.29],
  ["문경의 서북서풍","체감온도 9도 차이",-1,"hills",.44],
  ["장수의 아침","산 너머 두 도시",1,"woods",.47],
  ["서해를 건너","바람에 뒤집힌 온도 순서",-1,"islands",.39],
  ["태백의 능선","약한 바람이 분 두 곳",1,"ridge",.28],
  ["반도를 가로질러","서울과 부산의 영하권 한낮",1,"cities",.56],
  ["동해의 푸른 골","섬과 육지 사이의 해저 지형",1,"deep",.48],
  ["가장 짧은 비행","두 관측소를 잇는 5km",-1,"cities",.51],
  ["한라산을 넘어","남북으로 갈린 체감온도",1,"volcano",.56],
  ["제주의 서쪽 끝","고산에 몰아친 북북서풍",-1,"volcano",.49],
  ["남서쪽 물길","목포의 바람과 해남의 바람",1,"islands",.44],
  ["별이 뜬 고개","밤 9시, 17.3도 차이",-1,"stars",.41]
];
export const two=n=>String(n).padStart(2,"0");
export function reading(s,day,hour){
  const row=s[day][hour];
  if(!row||row.some(v=>v==null))return null;
  const [temp,feel,speed,direction]=row;
  return {station:s,id:s.id,name:s.name,day,hour,temp,feel,speed,direction,
    air:display(temp,"°C"),chill:display(feel,"°C"),wind:windName(direction)+" "+display(speed,"m/s")};
}
export function validPair(a,b,day,hour){
  return !!a&&!!b&&a.id!==b.id&&Number.isInteger(hour)&&hour>=0&&hour<=23&&["prev","now"].includes(day)&&
    !!reading(a,day,hour)&&!!reading(b,day,hour);
}
export function journey(stations,input={}){
  const {day="now"}=input;
  if(!["prev","now"].includes(day))return null;
  const index=input.index??(input.a!=null?-1:0);
  const raw=index<0?input:routes[index];
  if(!raw)return null;
  const {a,b,hour}=raw;
  const left=stations.find(s=>s.id===a),right=stations.find(s=>s.id===b);
  if(!validPair(left,right,day,hour))return null;
  const match=routeIndex({a,b});
  const id=match>=0&&routes[match].hour===hour?match:-1;
  const [name,subtitle,side,biome,mark]=stories[id]??[left.name+"에서 "+right.name+"까지","내가 고른 두 지점",a%2?1:-1,"custom",.5];
  const tr=transect(left,right);
  const reverse=day==="now"?"prev":"now";
  const obs=[reading(left,day,hour),reading(right,day,hour)];
  const other=validPair(left,right,reverse,hour);
  const date=day==="now"?26:25;
  const tag=id<0?"s/"+a+"/"+b+"/"+date+"/"+hour:(id+1)+"/"+date;
  const seed=((a*173+b)*97+hour)*13;
  return {tr,obs,a,b,date,hour,day,name,subtitle,side,biome,mark,seed,index:id,tag,
    map:sectionLink({a,b,hour,day,metric:1}),reverse:other?reverse:null,
    label:dayTitle(day)+" "+time(hour),pair:left.name+" – "+right.name};
}
export function parseTrip(hash,stations){
  const featured=/^#aerial\/([1-9]|1[0-2])(?:\/(25|26))?$/.exec(hash);
  if(featured)return journey(stations,{index:+featured[1]-1,day:featured[2]==="25"?"prev":"now"});
  const selected=/^#aerial\/s\/(\d{2,3})\/(\d{2,3})\/(25|26)\/(\d{1,2})$/.exec(hash);
  if(!selected)return null;
  return journey(stations,{a:+selected[1],b:+selected[2],day:selected[3]==="25"?"prev":"now",hour:+selected[4]});
}

// Transform a ground wind into the route frame. The local north is measured
// at that end of the line. It only drives the fictional motion in that take.
export function breeze(tr,observation){
  const p=observation.station;
  const a=tr.place(p),b=tr.place({...p,lat:p.lat+.0001});
  const angle=Math.atan2(b.x-a.x,a.z-b.z);
  const [east,south]=windVector(observation.direction);
  const s=Math.sin(angle),c=Math.cos(angle);
  // Some calm rows include a measured 0.1–0.4 m/s but no bearing.
  // Preserve the reading, never invent a direction for the moving lines.
  const force=observation.direction===16?0:observation.speed/10;
  return {east,south,right:(s*east+c*south)*force,along:(c*east-s*south)*force,
    force,drift:limit(force/16),frost:limit((10-observation.feel)/280)};
}
