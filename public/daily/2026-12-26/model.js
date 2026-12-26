export const CANONICAL="https://po-mato.github.io/daily/2026-12-26/";
export const title="12월 26일 한파 지도";
export const date="2026-12-26";
export const defaultState={id:100,hour:7,metric:1,day:"now"};
const compass="북 북북동 북동 동북동 동 동남동 남동 남남동 남 남남서 남서 서남서 서 서북서 북서 북북서 정온".split(" ");
const aliases={100:"평창 강원",105:"강원",108:"종로 서울특별시",119:"경기",184:"제주도",185:"제주도",188:"제주도 서귀포",189:"제주도",115:"울릉",102:"옹진 인천",169:"신안",251:"전북",156:"전남",90:"고성",296:"부산"};
export const time=h=>String(h).padStart(2,"0")+":00";
export const dayTitle=day=>day==="now"?"26일":"25일";
export const kind=m=>m===1?"체감온도":"기온";
export const display=(n,suffix="")=>n==null?"—":(n<0?"−":"")+(Math.abs(n)/10).toFixed(1)+suffix;
export const windName=i=>i==null?"":compass[i]+(i===16?"":"풍");
export const observation=(day,hour)=>"https://www.weather.go.kr/w/weather/land/city-obs.do?tm=2026.12."+(day==="now"?"26":"25")+"."+time(hour)+"&type=t99&mode=0&reg=100&auto_man=m&stn=0";

export function summary(data,day,hour){
  const values=data.map(s=>s[day][hour]).filter(Boolean);
  const temps=values.filter(row=>row[0]!=null);
  const feels=values.filter(row=>row[1]!=null);
  return {count:temps.length, freezing:temps.filter(row=>row[0]<0).length, feels:feels.length, deep:feels.filter(row=>row[1]<=-100).length};
}
export function difference(station,hour,metric){
  const n=station.now[hour]?.[metric],p=station.prev[hour]?.[metric];
  return n==null||p==null?null:n-p;
}
export function matches(s,word){
  const q=word.normalize("NFC").toLowerCase().replace(/\s+/g,"").replace(/(특별자치도|특별시|광역시)$/,"");
  return (s.name+" "+s.id+" "+(aliases[s.id]||"")).includes(q);
}
export function rank(stations,state,word,sort){
  const val=s=>s[state.day][state.hour]?.[state.metric]??Infinity;
  const diff=s=>difference(s,state.hour,state.metric)??Infinity;
  const get=sort==="low"?val:diff;
  const rows=stations.filter(s=>matches(s,word));
  if(sort!=="name")rows.sort((a,b)=>get(a)-get(b)||a.id-b.id);
  if(word.trim())rows.sort((a,b)=>Number(b.name===word.trim())-Number(a.name===word.trim()));
  return rows;
}
export function fragment({id,hour,metric,day}){
  return "#"+[id,hour,metric,day==="now"?26:25].join("-");
}
export function interpret(hash,stations){
  const match=/^#(\d{2,3})-(\d{1,2})-([01])-(25|26)$/.exec(hash);
  if(!match||!stations.some(s=>s.id===+match[1])||+match[2]>=stations[0].now.length)return {...defaultState};
  return {id:+match[1],hour:+match[2],metric:+match[3],day:match[4]==="26"?"now":"prev"};
}
export const project=(lon,lat)=>[236+(lon-127.65)*100*Math.cos(35.93*Math.PI/180),285+(35.93-lat)*100];
export function windVector(direction){
  if(direction==null||direction===16)return [0,0];
  const angle=direction*Math.PI/8;
  return [-Math.sin(angle),Math.cos(angle)];
}
export const palette=[[82,44,182],[90,83,246],[55,112,250],[22,161,238],[29,207,217],[127,233,209],[255,237,153],[255,174,89]];
export function rgb(n){
  const step=Math.max(0,Math.min(7,(n+250)/50));
  const i=Math.min(6,Math.floor(step));
  return palette[i].map((c,k)=>Math.round(c+(step-i)*(palette[i+1][k]-c)));
}
