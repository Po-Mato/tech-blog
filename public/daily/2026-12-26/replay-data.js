import {time,kind,dayTitle,display,difference} from "./model.js";

export const BASE={id:100,day:"prev",hour:14,metric:0,split:null};
export const indexOf=({day,hour})=>hour+(day==="prev"?0:24);
export const momentAt=i=>({day:i<24?"prev":"now",hour:i%24});
export const dateOf=day=>day==="prev"?25:26;
export const when=s=>dayTitle(s.day)+" "+time(s.hour);
export const replayHash=({id,day,hour,metric,split})=>"#replay/"+id+"/"+dateOf(day)+"/"+hour+"/"+metric+(split==null?"":"/"+split);
export function readReplay(hash,stations){
  const m=/^#replay\/(\d{2,3})\/(25|26)\/(\d|1\d|2[0-3])\/([01])(?:\/(100|[1-9]?\d))?$/.exec(hash);
  if(!m||!stations.some(s=>s.id===+m[1]))return {...BASE};
  return {id:+m[1],day:m[2]==="25"?"prev":"now",hour:+m[3],metric:+m[4],split:m[5]==null?null:+m[5]};
}
export function census(stations,metric=0){
  return Array.from({length:48},(_,i)=>{
    const {day,hour}=momentAt(i);
    const values=stations.map(s=>s[day][hour]?.[metric]??null);
    const valid=values.filter(Number.isFinite);
    const min=Math.min(...valid),max=Math.max(...valid);
    const freezing=valid.filter(n=>n<0).length,deep=valid.filter(n=>n<=-100).length;
    return {i,day,hour,metric,values,count:valid.length,freezing,deep,min,max,
      lowest:stations.filter((_,j)=>values[j]===min),highest:stations.filter((_,j)=>values[j]===max)};
  });
}
export function changes(stations,hour,metric){
  const values=stations.map(station=>({station,value:difference(station,hour,metric)}));
  const pairs=values.filter(p=>p.value!=null).sort((a,b)=>a.value-b.value||a.station.id-b.station.id);
  const down=pairs.filter(p=>p.value<0).length;
  const up=pairs.filter(p=>p.value>0).length;
  const crossed=pairs.filter(({station})=>station.prev[hour][metric]>=0&&station.now[hour][metric]<0);
  return {count:pairs.length,down,up,crossed:crossed.length,flat:pairs.length-down-up,pairs};
}
export function durationGroups(s,metric){
  const values=[...s.prev,...s.now].map(r=>r?.[metric]??null);
  const runs=[];
  let last=null;
  for(let k=0;k<values.length;k++){
    if(values[k]==null||values[k]>=0){last=null;continue}
    if(!last){
      last={from:k,to:k,count:1};
      runs.push(last);
    }else{last.to=k;last.count++}
  }
  const total=runs.reduce((a,b)=>a+b.count,0);
  const count=values.filter(Number.isFinite).length;
  const longest=runs.reduce((a,b)=>a&&a.count>=b.count?a:b,null);
  const known=values.filter(Number.isFinite);
  return {runs,total,longest,count,values,low:known.length?Math.min(...known):null,high:known.length?Math.max(...known):null};
}
const signed=(x,suffix)=>x==null?"기록 없음":display(x,suffix);
export function describe(d){
  const {freezing,count,deep}=d;
  if(!count)return "관측값을 확인할 수 없어요.";
  if(freezing===count)return "관측값이 있는 모든 지점이 영하였어요.";
  if(deep>0)return "이 중 "+deep+"곳은 영하 10도 이하였어요.";
  return "가장 낮은 "+kind(d.metric)+"는 "+signed(d.min,"°C")+"였어요.";
}
export function focusDescription(c,s){
  const v=s[c.day][c.hour]?.[c.metric];
  const label=s.name+" "+when(c)+" "+kind(c.metric);
  if(v==null)return label+" 기록 없음";
  return label+" "+display(v,"°C");
}
export const chapters=[
  {i:14,id:108,metric:0,title:"25일 오후의 기온",body:"전국 97곳 중 5곳이 영하였어요. 그 뒤 몇 시간 동안 숫자가 빠르게 바뀝니다."},
  {i:18,id:108,metric:0,title:"절반을 넘어선 저녁",body:"오후 5시 39곳이던 영하 지점이 6시에는 49곳으로 늘었어요."},
  {i:23,id:108,metric:0,title:"밤 11시, 91곳이 영하",body:"성탄절이 끝나기 한 시간 전, 97개 관측 지점 중 91곳에서 기온이 0°C 아래로 내려갔어요."},
  {i:24,id:185,metric:0,title:"자정의 제주 고산",body:"고산에서 초속 24.1m의 바람이 불었어요. 26일 97개 지점의 정시 풍속 중 가장 높은 값이에요."},
  {i:31,id:100,metric:1,title:"대관령 체감 영하 25.8도",body:"오전 7시 기온은 영하 16.5도, 서풍은 초속 5.2m였어요. 전날 같은 시각보다 체감온도가 19.7도 낮았어요."},
  {i:36,id:108,metric:0,title:"한낮에도 얼어붙은 서울",body:"서울은 낮 12시에도 영하 9.2도였어요. 전국에서 기온 기록이 있는 96곳 중 91곳이 영하였어요."},
  {i:39,id:115,metric:0,title:"눈이 쌓인 울릉도",body:"울릉도 지면의 적설은 7시 17.3cm에서 15시 41.7cm로 늘었어요. 각 시각에 쌓여 있던 눈의 깊이예요."},
  {i:43,id:100,metric:1,title:"기온보다 11.4도 더 낮게",body:"저녁 7시 대관령은 기온 영하 14.2도, 체감 영하 25.6도였어요. 26일 정시 관측 중 두 수치의 차이가 가장 컸어요."}
];
export function chapterState(index){
  const c=chapters[index];
  return {...momentAt(c.i),metric:c.metric,id:c.id,split:null};
}

export function orderChanges(diff,hour,metric,order,onlyCrossing){
  const rows=diff.pairs.map(p=>{
    const a=p.station.prev[hour][metric],b=p.station.now[hour][metric];
    return {station:p.station,a,b,delta:p.value,transition:a>=0&&b<0};
  }).filter(r=>!onlyCrossing||r.transition);
  if(order==="reverse")rows.sort((x,y)=>y.delta-x.delta||x.station.id-y.station.id);
  if(order==="cold")rows.sort((x,y)=>x.b-y.b||x.station.id-y.station.id);
  if(order==="area")rows.sort((x,y)=>x.station.name.localeCompare(y.station.name,"ko"));
  return rows;
}
