import {display,time,dayTitle,kind} from "../model.js";
import {transect} from "./geo.js";

// The curated routes name actual station IDs and KST observation hours.
// Scores, terrain and weather remain independent.
export const routes=[
  {a:100,b:105,hour:7,title:"고갯마루에서 강릉까지",hint:"대관령의 체감온도가 영하 25.8도까지 내려간 아침이에요. 강릉까지의 단면을 따라 산줄기가 낮아지는 모습을 살펴보세요."},
  {a:273,b:137,hour:7,title:"기온은 1도 차이였는데",hint:"문경과 상주의 기온은 1도 차이였어요. 체감온도로 바꾼 뒤 두 곳의 바람을 함께 확인해 보세요."},
  {a:248,b:247,hour:7,title:"장수와 남원의 아침",hint:"전날 아침 두 곳 모두 영상이었어요. 26일엔 바람이 더 강한 장수에서 기온과 체감온도가 크게 벌어졌어요."},
  {a:102,b:108,hour:8,title:"더 따뜻하고 더 추운 섬",hint:"백령도의 기온은 서울보다 5도 높았어요. 체감온도는 어느 쪽이 더 낮았을까요? 바다 건너 두 곳의 바람도 살펴보세요."},
  {a:216,b:106,hour:8,title:"산지와 동해안의 약한 바람",hint:"26일 오전 8시 태백과 동해의 풍속은 모두 초속 1.5m 미만이에요. 두 곳 모두 기온과 체감온도가 같은 값으로 기록됐어요."},
  {a:108,b:159,hour:12,title:"서울에서 부산까지 영하",hint:"두 도시 모두 한낮에 영하였어요. 전날 낮에는 두 곳의 기온이 모두 영상이었습니다. 같은 시각으로 비교해 보세요."},
  {a:115,b:106,hour:13,title:"두 해안 사이의 깊은 바다",hint:"울릉도에서 동해로 이은 선 아래로는 깊은 바다가 있어요. 관측은 양끝의 지상에서 이뤄졌습니다."},
  {a:131,b:181,hour:14,title:"청주의 가까운 두 관측소",hint:"이 지도에 담긴 97곳 중 직선거리가 가장 가까운 두 지점이에요. 같은 시각에 풍속과 체감온도가 얼마나 달랐는지 보세요."},
  {a:184,b:189,hour:15,title:"제주도 남북으로 갈린 체감",hint:"제주와 서귀포 모두 기온은 영상이었어요. 체감온도는 제주가 영하, 서귀포는 영상이었습니다. 산을 가로지른 선과 두 지점의 바람을 함께 보세요."},
  {a:185,b:188,hour:15,title:"고산에 분 초속 18.9m의 바람",hint:"고산과 성산은 기온의 순서와 체감온도의 순서가 뒤바뀌어요. 같은 시각 고산의 바람을 조종석에서도 체험할 수 있어요."},
  {a:165,b:261,hour:15,title:"목포와 해남의 오후",hint:"목포에서 불던 바람은 해남의 네 배가 넘었어요. 두 곳의 체감온도 차이는 기온 차이보다 컸습니다."},
  {a:100,b:104,hour:21,title:"밤 9시, 17.3도 차이",hint:"대관령과 북강릉의 밤 기온은 모두 영하였어요. 체감온도 차이가 17.3도까지 벌어진 시각입니다."}
];
export const initial=()=>({...pickRoute(0)});
export function pickRoute(i){
  const {a,b,hour}=routes[i];return {a,b,hour,day:"now",metric:1};
}
export function link({a,b,hour,day,metric,spot=.5}){
  const code=Math.round(Math.max(0,Math.min(1,spot))*100000);
  return "#terrain/"+[a,b,day==="now"?26:25,hour,metric].join("/")+(code===50000?"":"/p"+code);
}
export function readRoute(hash,stations){
  const x=/^#terrain\/(\d{2,3})\/(\d{2,3})\/(26|25)\/(\d{1,2})(?:\/([01])(?:\/p(\d{1,6}))?)?$/.exec(hash);
  if(!x||!stations.some(s=>s.id===+x[1])||!stations.some(s=>s.id===+x[2])||+x[1]===+x[2]||+x[4]>23||+x[6]>100000)return null;
  return {a:+x[1],b:+x[2],hour:+x[4],metric:x[5]==null?1:+x[5],day:x[3]==="26"?"now":"prev",...(x[6]==null?{}:{spot:+x[6]/100000})};
}
export const routeIndex=({a,b})=>routes.findIndex(r=>r.a===a&&r.b===b);
export const forMap=({id,hour,day,metric},stations)=>{
  const curated=routes.find(r=>r.a===id||r.b===id);
  const station=stations.find(s=>s.id===id);
  if(!station)return initial();
  let b=curated?(curated.a===id?curated.b:curated.a):null;
  if(!b){
    const nearby=stations.filter(s=>s.id!==id).map(s=>{
      const km=transect(station,s).distance;
      const x=station[day][hour]?.[metric],y=s[day][hour]?.[metric];
      return {km,id:s.id,valid:y!=null,diff:x!=null&&y!=null?Math.abs(x-y):0};
    }).sort((a,b)=>a.km-b.km);
    const local=nearby.filter(r=>r.valid&&r.km<=38);
    b=(local.sort((a,b)=>b.diff-a.diff||a.km-b.km)[0]??nearby.find(x=>x.valid)??nearby[0]).id;
  }
  return {a:id,b,day,hour,metric};
};

export function compareAt(a,b,{day,hour,metric}){
  const left=a[day][hour]?.[metric]??null;
  const right=b[day][hour]?.[metric]??null;
  const difference=left==null||right==null?null:left-right;
  const gap=difference==null?null:Math.abs(difference);
  const lower=!difference?null:difference<0?a:b;
  return {left,right,gap,lower,hour};
}
export function daily(a,b,state){
  const series=Array.from({length:24},(_,hour)=>compareAt(a,b,{...state,hour}));
  const samples=series.filter(row=>row.gap!=null);
  const current=series[state.hour];
  const maximum=Math.max(...samples.map(row=>row.gap));
  const peak=samples.filter(row=>row.gap===maximum);
  let range=[Infinity,-Infinity];
  for(const {left,right} of series)for(const n of [left,right]){
    if(n!=null)range=[Math.min(range[0],n),Math.max(range[1],n)];
  }
  if(!Number.isFinite(range[0]))range=[-100,100];
  return {series,samples,current,peak,range};
}
export function describe(a,b,state){
  const {lower,gap}=compareAt(a,b,state);
  const lead=dayTitle(state.day)+" "+time(state.hour)+" "+a.name+"·"+b.name+" "+kind(state.metric);
  return lead+(gap==null?" · 비교할 관측값이 부족해요":lower?" · "+lower.name+" 쪽이 "+display(gap,"°C")+" 낮아요":" · 두 곳의 값이 같아요");
}

export function missingAt(data,a,b,metric){
  if(data.samples.length===24)return "";
  const reasons=[];
  for(const [key,station] of [["left",a],["right",b]]){
    const ranges=[];
    for(const row of data.series){
      if(row[key]!=null)continue;
      const last=ranges.at(-1);
      if(last&&last.end+1===row.hour)last.end=row.hour;
      else ranges.push({start:row.hour,end:row.hour});
    }
    if(ranges.length)reasons.push(station.name+" "+ranges.map(({start,end})=>time(start)+(end===start?"":"~"+time(end))).join(", "));
  }
  return data.samples.length+"개 시각 비교 · "+reasons.join(" · ")+" "+kind(metric)+" 기록 없음";
}
