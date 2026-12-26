import {available,nearestReading} from "./chill.js";
import {difference,display,matches,windName} from "./model.js";
import {missions} from "./flight/missions.js";

// These are editorial itineraries, not a claim that a front moved along the route.
// 1–6 are printed on the patches and used in durable URLs. No progress in links.
export const itineraries=[
  {name:"첫 교신",tag:"아침부터 노을까지",metric:"air",
    note:"기온이 영하였던 네 순간을 따라가요. 비행대의 첫 네 임무와 이어져요.",
    stops:[[156,7],[216,8],[108,12],[159,17]]},
  {name:"혹한의 능선",tag:"영하 13도 아래",metric:"air",
    note:"각 지점에서 26일 정시 기온이 가장 낮았던 시각이에요. 파주는 오전 일부 관측이 비어 있어요.",
    stops:[[99,23],[98,8],[95,8],[100,8]]},
  {name:"하루 사이",tag:"아침 7시 체감 급락",metric:"drop",
    note:"전날 같은 시각보다 체감온도가 19도 넘게 낮아진 곳이에요. 두 날의 바람을 비교해 보세요.",
    stops:[[273,7],[272,7],[277,7],[152,7]]},
  {name:"눈의 깊이",tag:"땅에 쌓인 눈",metric:"snow",
    note:"26일 정시 관측에서 적설이 가장 깊었던 순간이에요. 적설에는 전날까지 쌓인 눈도 남아 있을 수 있어요.",
    stops:[[252,22],[251,23],[243,7],[115,17]]},
  {name:"바람 등대",tag:"초속 12m 이상",metric:"speed",
    note:"섬과 항구를 따라가며 26일 정시 풍속이 가장 높았던 때를 만나요. 바람이 비행에 미치는 영향을 살펴보세요.",
    stops:[[102,0],[169,0],[165,0],[168,11]]},
  {name:"제주 일주",tag:"오후 3시, 네 방향",metric:"feel",
    note:"같은 섬, 같은 시각인데도 바람에 따라 체감온도가 달라져요. 제주 북쪽에서 동쪽으로 출발해요.",
    stops:[[184,15],[188,15],[189,15],[185,15]]}
];
export const tour=n=>itineraries[n-1];
export const tripOf=id=>itineraries.findIndex(t=>t.stops.some(x=>x[0]===id))+1;
export const stamped=(stamps,id,hour)=>!!(stamps[id]&(1<<hour));
export function visit(stamps,{id,hour,day}){
  if(day!=="now")return null;
  const previous=stamps[id]||0;
  stamps[id]=previous|(1<<hour);
  const trip=tripOf(id);
  const earned=!previous&&trip&&tour(trip).stops.every(([code])=>stamps[code])?trip:0;
  return {first:!previous,newHour:stamps[id]!==previous,earned};
}
export function collected(stamps,stations){
  const at=itineraries.map(t=>t.stops.filter(([id])=>stamps[id]).length);
  const patches=at.filter((v,i)=>v===itineraries[i].stops.length).length;
  let places=0,hours=0,slots=0;
  for(const s of stations){
    let any=false;
    s.now.forEach((row,h)=>{
      if(!available(row))return;
      slots++;
      if(stamped(stamps,s.id,h)){any=true;hours++}
    });
    if(any)places++;
  }
  return {places,hours,slots,patches,at,all:places===stations.length};
}
export function flightRoute({id,hour}){
  return {id,hour,day:"now",index:missions.findIndex(m=>m.id===id&&m.hour===hour)};
}
export function passportHash({id,hour}){
  return "#passport/"+id+"/"+hour+"/"+tripOf(id);
}
export function discover(station,hour){
  const id=station.id,trip=tripOf(id);
  const recommended=tour(trip)?.stops.find(x=>x[0]===id)[1]??7;
  return {trip,id,hour:nearestReading(station,"now",hour??recommended)};
}
export function journey(stations,stamps,trip){
  const stops=tour(trip).stops;
  const [id,hour]=stops.find(([code])=>!stamps[code])||stops[0];
  return discover(stations.find(s=>s.id===id),hour);
}
export function readPassport(hash,stations,stamps){
  const match=/^#passport\/(\d{2,3})\/(\d|1\d|2[0-3])(?:\/[0-6])?$/.exec(hash);
  if(match){
    const s=stations.find(x=>x.id===+match[1]);
    if(s)return discover(s,+match[2]);
  }
  const t=itineraries.findIndex(r=>r.stops.some(([id])=>!stamps[id]))+1;
  if(t)return journey(stations,stamps,t);
  return discover(stations.find(s=>!stamps[s.id])||stations[0]);
}
export function nextUnseen(stations,stamps,here){
  const t=tour(here.trip);
  // Prefer the remaining stops, then another unfinished patch, then the nearest
  // unvisited station. Ties are deterministic. Distances are used only for order.
  if(t){
    const i=t.stops.findIndex(([id])=>id===here.id);
    const stop=t.stops.slice(i+1).concat(t.stops.slice(0,i)).find(([id])=>!stamps[id]);
    if(stop)return discover(stations.find(s=>s.id===stop[0]));
    const fresh=itineraries.findIndex(r=>r!==t&&r.stops.some(([id])=>!stamps[id]))+1;
    if(fresh)return journey(stations,stamps,fresh);
  }
  const from=stations.find(s=>s.id===here.id);
  const d=s=>Math.hypot(s.lat-from.lat,(s.lon-from.lon)*Math.cos(from.lat*Math.PI/180));
  const neighbor=stations.filter(s=>s!==from&&!stamps[s.id]).sort((a,b)=>d(a)-d(b)||a.id-b.id)[0];
  if(neighbor)return discover(neighbor);
  return null;
}
export function catalogue(stations,stamps,query,filter){
  const selected=stations.filter(s=>matches(s,query)&&
    (filter==="all"||(filter==="new"?!stamps[s.id]:!!stamps[s.id])));
  if(query.trim())selected.sort((a,b)=>Number(b.name===query.trim())-Number(a.name===query.trim()));
  return selected;
}
export function valueAt(s,hour,metric,history){
  const [air,feel,speed,dir]=s.now[hour];
  const delta=difference(s,hour,1);
  if(metric==="snow")return ["적설",display(history[s.id].snow[24+hour],"cm")];
  if(metric==="speed")return [windName(dir),display(speed,"m/s")];
  if(metric==="drop")return ["체감 변화",(delta>0?"+":"")+display(delta,"°C")];
  if(metric==="feel")return ["체감",display(feel,"°C")];
  return ["기온",display(air,"°C")];
}
