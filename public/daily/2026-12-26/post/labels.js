import {display,time,windName,observation,fragment} from "../model.js";
import {icon} from "../hearth/panel.js";
import {start,eye} from "./score.js";
import {settings} from "./fall.js";

export {icon};
export const $=name=>document.getElementById("pc-"+name);
export const set=(id,s)=>{$(id).innerHTML=s};
export const text=(id,s)=>{$(id).textContent=s};
export const label=(el,name)=>{el.setAttribute("aria-label",name);el.title=name};
export const pressed=(el,on)=>el.setAttribute("aria-pressed",String(!!on));
export const hide=(id,on)=>{$(id).hidden=!!on};
export const met=n=>(n/100).toFixed(2)+"m";
export const hour=n=>String(n).padStart(2,"0")+"시";
export const deg=n=>display(n,"°C");
export const speed=row=>display(row[2]," m/s");
export const wind=row=>windName(row[3])+" "+speed(row);
export const titleOf=leg=>leg.station.name+" "+time(leg.hour);
export const clock=(t,max)=>t.toFixed(2)+(max?" / "+max.toFixed(2):"")+"초";
export const stateFor=({station,hour},day="now")=>({id:station.id,hour,metric:1,day});
export const mapOf=leg=>fragment(stateFor(leg));
export const replayOf=leg=>"#replay/"+leg.station.id+"/26/"+leg.hour+"/1/50";
const txt=(d,a,b)=>d===0?"":(d>0?a:b)+" "+met(Math.abs(d));
export const directions=(x,z)=>[txt(x,"동","서"),txt(z,"남","북")].filter(Boolean).join(" · ")||"정중앙";
export const coord=input=>directions(input.x*25,input.z*25);
export const nameOf=input=>settings[input.mode].name;

export function span(x,z){
  return '동서 '+(x?txt(x,"동","서"):"중앙")+', 남북 '+(z?txt(z,"남","북"):"중앙");
}
// With the same chute, shifting the release point translates the whole
// path. Always subtract any steps already taken since the first throw.
export function correction(result,aim=result.input){
  if(aim.mode!==result.input.mode)return "낙하산이 바뀌었어요. 천천히 떨어질수록 멀리 밀려요.";
  const {x,z}=result.now;
  const dx=(result.input.x-aim.x-Math.round(x/25))*25;
  const dz=(result.input.z-aim.z-Math.round(z/25))*25;
  if(!dx&&!dz){
    const miss=Math.hypot(result.gate.x+(aim.x-result.input.x)*25,result.gate.z+(aim.z-result.input.z)*25);
    return Math.round(miss)<=eye?"중앙에 가장 가까운 자리예요. 우표도 노려 보세요.":"중앙에 가까워요. 고리를 노리려면 낙하산을 바꿔 보세요.";
  }
  return (aim===result.input?"같은 낙하산으로 ":"중앙까지 ")+directions(dx,dz)+" 옮겨 보세요.";
}
export function placement(leg,input){
  const {x,z}=start(leg,input.mode);
  return x===input.x&&z===input.z;
}
export const pushed=dir=>dir===16?"정온":windName((dir+8)%16).slice(0,-1)+"쪽으로 이동";
export function bearing(row){
  const dir=row[3];
  const symbol=dir===16?'<circle cx="12" cy="12" r="4.8" stroke="currentColor" stroke-width="2.3" fill="none"/>':
    '<path d="M12 22 2.7 2.1 12 7l9.3-4.9Z" fill="currentColor"/>';
  return `<svg aria-hidden="true" viewBox="0 0 24 24" class="pc-arrow" style="transform:rotate(${dir*22.5}deg)">${symbol}</svg>`;
}
export function readout(leg){
  return [leg.prev,leg.now].map((row,i)=>`<div class="pc-day pc-day-${i}">
    <strong>${25+i}일</strong>
    <div><div class="pc-wind">${bearing(row)} ${windName(row[3])} <b>${speed(row)}</b><span class="sr">${pushed(row[3])}</span></div>
    <p>기온 ${deg(row[0])} <span>체감 ${deg(row[1])}</span></p></div>
  </div>`).join("");
}
export function references(leg){
  const source=day=>observation(day,leg.hour).replaceAll("&","&amp;");
  return `<div class="pc-refs">
    <a href="${mapOf(leg)}">${icon("globe")} ${leg.station.name} 지도</a>
    <a href="${replayOf(leg)}">${icon("split")} 48시간 비교</a>
    <a href="${source("prev")}" target="_blank" rel="noreferrer">25일 관측표 ${icon("arrow")}</a>
    <a href="${source("now")}" target="_blank" rel="noreferrer">26일 관측표 ${icon("arrow")}</a>
  </div>`;
}
export function difference(leg){
  const {prev,now,hour:h,station}=leg;
  const feels=now[1]-prev[1];
  const phrase=feels?deg(Math.abs(feels))+(feels<0?" 낮았어요":" 높았어요"):"같았어요";
  const from=windName(now[3]);
  const lower=now[2]<prev[2];
  const delta=display(Math.abs(now[2]-prev[2])," m/s");
  const trend=now[2]===prev[2]?"같았어요":delta+(lower?" 줄었어요":" 늘었어요");
  const windChange=prev[3]===now[3]?"풍향은 같고":"바람은 "+windName(prev[3])+"에서 "+from+"으로 바뀌었고";
  return `<strong>12월 26일 ${station.name} ${hour(h)}</strong><p>체감온도는 ${deg(now[1])}로 전날 같은 시각과 비교해 ${phrase}. ${windChange} 풍속은 ${trend}.</p>`;
}
