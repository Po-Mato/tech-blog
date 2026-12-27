import {display} from "../model.js";
import {chapters,counterparts} from "./chapters.js";
import {actual,clockHour,dayNumber} from "./weather.js";
import {assemble} from "./routes.js";
import {compact} from "./circuit.js";
import {icon,starLine} from "./panel.js";

export function keepsakes(stations,all){
  return chapters.map((now,i)=>{
    const prev=counterparts[i],station=stations.find(s=>s.id===now.id);
    const stars=[all.twins[i].stars,all.scores[i].stars];
    const days=[25,26].filter((_,j)=>stars[j]);
    let comparison;
    for(let j=0;j<now.count;j++){
      const earlier=actual(station,prev.start+j),later=actual(station,now.start+j);
      if(!earlier||!later)continue;
      const diff=later.feel-earlier.feel;
      if(!comparison||Math.abs(diff)>Math.abs(comparison.diff)){
        comparison={earlier,later,diff};
      }
    }
    return {k:now.number,station,now,prev,days,stars,comparison};
  });
}
const print=s=>`<canvas data-ht-stamp="${s.k}" data-day="${s.days.join("·")}" width="480" height="422" aria-hidden="true"></canvas>`;
const amount=v=>display(v,"°C");
const button=(s,extra="")=>`<button id="ht-letter-${s.k}" data-ht-letter="${s.k}" ${extra}>
  ${print(s)}
  <b>${s.k}장 · ${s.station.name}</b>
  <span>${s.days.length===2?"두 날 완주":s.days.length?s.days[0]+"일 도착":"기다리는 중"}</span>
</button>`;
export function album(stations,all){
  const group=keepsakes(stations,all);
  const total=all.paired+all.count,places=total-all.both;
  const headline=total===32?"열여섯 마을에서 온 편지를 모두 모았어요.":total?"우표를 누르면 두 날의 날씨와 편지를 볼 수 있어요.":"이야기 한 편을 마치면 마을에서 편지와 우표가 와요.";
  return `<div class="ht-scroll">
    <div class="ht-bookmark">
      <div>우표 <b>${places}</b> / 16</div>
      <div>편지 <b>${total}</b> / 32</div>
      <div>두 날 <b>${all.both}</b> / 16</div>
    </div>
    <p>${headline} 25일과 26일에 같은 장을 마치면 우표에 두 날짜가 찍혀요.</p>
    <div class="ht-inline ht-press">
      ${total?`<button class="ht-primary" data-ht-act="poster">${icon("save")}우표첩 저장</button>`:""}
      <button data-ht-act="book">${icon("booklet")}이야기 목록</button>
    </div>
    <div id="ht-press-note" role="status"></div>
    <div class="ht-plates">${group.map(s=>button(s,s.days.length?'class="delivered"':"")).join("")}</div>
    <p class="ht-foot">2026년 12월 기상청 지상관측 · 한국 표준시<br>마을의 편지와 그림은 게임을 위해 지었어요.</p>
  </div>`;
}
function tale(item,journal,stations){
  const {win}=journal.read(assemble(stations,item.tag));
  const date=dayNumber(item.start);
  return `<section class="ht-leaf">
    <h4>${date}일 · ${item.title}${win?starLine(win.grade):""}</h4>
    <p>${win?item.answer:item.call}</p>
    <div class="ht-inline">
      ${win?`<button data-ht-go="${item.tag}/watch/${compact(win.actions)}">${icon("film")}${win.score}점 보기</button>`:""}
      <button data-ht-go="${item.tag}" ${win?"":'class="ht-primary"'}>${date}일 ${win?"열기":"교대 가기"}${icon("right")}</button>
    </div>
  </section>`;
}
function weather({earlier,later,diff}){
  const change=diff===0?"변화 없음":amount(Math.abs(diff))+(diff<0?" 하락":" 상승");
  return `<div class="ht-postmark">
    <small>두 교대의 체감온도 차가 가장 큰 시각</small>
    <b>${clockHour(later.k)}시 · ${change}</b>
    <span>25일 ${amount(earlier.feel)} → 26일 ${amount(later.feel)}</span>
  </div>`;
}
export function letter(stations,journal,k){
  const s=keepsakes(stations,journal.summary())[k-1];
  if(!s)return "";
  return `<div class="ht-scroll">
    <div class="ht-received">
      ${print(s)}
      <div>
        <div class="ht-kicker">${icon("letter")}${s.days.length?("편지 "+s.days.length+"통"):"배달 전"}</div>
        <h4>${k}장 · ${s.station.name}</h4>
        <span>${clockHour(s.now.start)}–${clockHour(s.now.start+s.now.count-1)}시</span>
      </div>
    </div>
    ${s.comparison?weather(s.comparison):""}
    ${tale(s.prev,journal,stations)}
    ${tale(s.now,journal,stations)}
    <button data-ht-act="letters" class="ht-more">${icon("letter")}우편함 보기</button>
  </div>`;
}
