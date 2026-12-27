import {label,page} from "./atlas.js";
import {time} from "../model.js";

export const icon=name=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-${name}"/></svg>`;
export const number=n=>n.toLocaleString("ko-KR");
export const ratio=(n,total)=>`<b>${number(n)}</b><span> / ${number(total)}</span>`;
const summaryLine=(name,count,total,href)=>`<a href="${href}"><span>${name}</span><span>${ratio(count,total)}</span>${icon("right")}</a>`;

export function template(){
  return `
  <div class="z-head">
    <h2 id="z-title">내 탐사 기록</h2>
    <a id="z-base" href="#base">${icon("base")}한파 기지</a>
    <button id="z-transfer" aria-haspopup="dialog" aria-controls="z-dialog">${icon("swap")}기록 옮기기</button>
  </div>
  <div class="z-cover">
    <div class="z-art">
      <canvas id="z-sky" width="1000" height="466" role="img" aria-label="눈 덮인 천문대 위 네 별자리"></canvas>
      <div id="z-stars"></div>
    </div>
    <div class="z-total">
      <div class="z-count"><p>완료한 미션</p><span id="z-finished"></span></div>
      <p id="z-caption"></p>
      <div id="z-totals"></div>
      <button id="z-card" aria-label="별자리 포스터 저장">${icon("save")}<span><span class="z-long">별자리 </span>포스터 저장</span></button>
    </div>
  </div>
  <p id="z-warning" hidden>저장이 제한돼 일부 기록이 이 탭에만 남아요. 닫기 전에 ‘기록 옮기기’에서 파일로 저장하세요.</p>
  <p id="z-live" class="sr" role="status"></p>
  <div id="z-room">
    <div id="z-games" role="group" aria-label="기록을 볼 게임"></div>
    <div id="z-ledger">
      <div class="z-chapter">
        <h3 id="z-heading"></h3>
        <div id="z-date" role="group" aria-label="미션의 관측일">
          <button id="z-26" data-z-day="26">26일</button><button id="z-25" data-z-day="25">25일</button>
        </div>
      </div>
      <div class="z-recommend">
        <a id="z-next"></a>
        <button id="z-remaining" aria-pressed="false" aria-controls="z-rows">${icon("checkmark")}<span>남은 미션만</span></button>
      </div>
      <div id="z-rows"></div>
      <p id="z-explain"></p>
    </div>
  </div>
  <div id="z-extra">
    <div class="z-tours">
      <div class="z-chapter"><h3>전국 탐사 휘장</h3><a id="z-passport" href="#passport">탐사 수첩 ${icon("right")}</a></div>
      <div id="z-patches"></div>
      <p>26일의 바람으로 비행해 네 곳에서 도장을 받으면 휘장 하나가 완성돼요. 장소를 누르면 수첩이 열려요.</p>
    </div>
    <div class="z-shelf">
      <h3>모은 것들</h3>
      <div id="z-rewards"></div>
    </div>
  </div>
  <div class="z-bottom"><div><b>다른 기기에서 이어서 하기</b><p id="z-save-tip"></p></div>
    <button id="z-backup" aria-haspopup="dialog" aria-controls="z-dialog">${icon("swap")}기록 옮기기</button>
  </div>
  <details id="z-notes">
    <summary>어떻게 세나요?</summary>
    <p>26일 비행 임무 12개에 25일과 26일의 관제탑 작전 각 24개, 발전소 교대 각 16개, 사진관 촬영 각 36장을 더해 총 164개예요. 두 날의 같은 장소에서 날씨에 따라 결과가 달라져요. 한 미션을 여러 번 마쳐도 한 번만 세요.</p>
    <p>게임의 별 세 개와 금빛 사진은 최고 등급으로 표시해요. 자유 비행·자유 촬영·자유 교대는 이 합계와 분리해 파일에 담아요. 연습, 시범, 다른 사람의 기록 보기, 열차 퀴즈의 답은 합계와 파일에 포함되지 않아요.</p>
    <p>26일 비행을 마친 관측소에 도장을 찍어요. 같은 장소라도 비행 시각이 다르면 시간대를 하나 더 세요. 기상청의 기온·체감온도·풍속·풍향이 모두 있는 2,318개 지점·시각만 세요. 그림은 게임을 위한 가상의 풍경이에요.</p>
    <p>공유 링크에는 선택한 게임과 날짜만 담아요. 포스터는 성적을 보여 주는 이미지입니다. 다른 기기에 내 기록을 옮기려면 기록 파일이 필요해요.</p>
  </details>`;
}

const tally=({name,count,total,hue,icon:g,key})=>`
  <button data-z-game="${key}" id="z-${key}" aria-controls="z-ledger" style="--tone:${hue}">
    <strong>${icon(g)}${name}</strong>
    <span>${ratio(count,total)}</span>
    <i aria-hidden="true"><i style="width:${100*count/total}%"></i></i>
  </button>`;
export function covers(data){
  const {sections,stamps,hangar,passport,gold,total,tours,mail}=data;
  return {
    games:sections.map(tally).join(""),
    stars:sections.map(s=>`<button data-z-sky="${s.key}" aria-label="${s.name} 별자리 · ${s.total}개 중 ${s.count}개 완료" aria-controls="z-ledger"></button>`).join(""),
    totals:`<div><span>최고 등급</span><span>${ratio(gold,total)}</span></div>`+
      summaryLine("관측소 도장",stamps.places,97,passport)+
      summaryLine("비행 시간대",stamps.hours,stamps.slots,passport),
    patches:tours.map(t=>`<a href="${t.href}"><canvas width="230" height="230" aria-hidden="true"></canvas>
      <b>${t.name}</b><span>${ratio(t.count,t.total)}</span>
      <span class="sr">${t.count===t.total?"완료 · ":"다음 · "}${t.station} ${time(t.hour)}</span></a>`).join(""),
    rewards:summaryLine("비행 기체",hangar.open,5,"#flight/hangar/"+Math.min(hangar.open,4))+
      summaryLine("기체 도색",hangar.paints,6,"#flight/hangar/0")+
      summaryLine("이틀치 편지",mail,16,"#hearth")+
      summaryLine("탐사 휘장",stamps.patches,6,passport)
  };
}
const rank=grade=>grade?`<span class="z-grade" data-grade="${grade}" aria-label="별 ${grade}개">${"★".repeat(grade)}<i aria-hidden="true">${"☆".repeat(3-grade)}</i></span>`:"";
function item(t){
  return `<a class="z-item" href="${t.href}" data-grade="${t.grade}">
    <span class="z-no">${label(t.n)}</span>
    <span class="z-topic"><b>${t.title}</b><small>${t.detail}</small></span>
    <span class="z-result">${rank(t.grade)}<b>${t.draft||t.score}</b></span>
    ${icon("right")}</a>`;
}
function sequence(tasks,remaining){
  const frames=[];
  for(let i=0;i<tasks.length;i+=3){
    const row=tasks.slice(i,i+3);
    if(remaining&&row.every(t=>t.grade))continue;
    const start=row[0];
    const lens=t=>{
      const filled=t.grade>0,score=filled?t.score:["출발","상공","도착"][t.index];
      return `<a href="${t.href}" data-grade="${t.grade}" aria-label="${start.title} · ${t.subject} · ${score}${t.grade===3?" · 금빛":""}">
        ${icon(filled?"checkmark":"aperture")}${score}</a>`;
    };
    frames.push(`<div class="z-strip">
      <span class="z-no">${label(start.n)}</span>
      <span class="z-topic"><b>${start.title}</b><small>${start.detail}</small></span>
      <div>${row.filter(t=>!remaining||!t.grade).map(lens).join("")}</div>
    </div>`);
  }
  return frames.join("");
}
const notes={
  flight:"한파가 덮친 26일의 열두 비행이에요. 체감온도는 출발 지점의 정시 관측값이에요.",
  tower:"절약한 에너지에 따라 별을 받아요. 두 날짜 중 하루만 마쳐도 기체를 여는 작전 수에 들어가요.",
  hearth:"두 날짜 모두 전기를 나눠 주면 같은 마을의 이야기를 이틀에 걸쳐 읽을 수 있어요.",
  aerial:"각 구간은 출발지, 상공, 도착지 순서예요. 저장한 사진에는 점수를 표시해요. 상공에는 지상 관측값을 넣지 않아요."
};
export function entries(data,view,remaining){
  const {game,day}=view;
  const {part,tasks,count,total,pick,action}=page(data,view);
  const show=remaining&&count<total;
  const rows=game==="aerial"?sequence(tasks,show):tasks.filter(t=>!show||!t.grade).map(item).join("");
  const title=part.name+" · "+day+"일";
  const subtitle=game==="aerial"?["출발","상공","도착"][pick.index]:"";
  return {rows,title,description:notes[game],summary:`${title} · ${total}개 중 ${count}개 완료`,
    next:`<strong>${action}</strong><span>${label(pick.n)} ${pick.title}${subtitle?" · "+subtitle:""}</span>${icon("right")}`,
    href:pick.href,heading:`${part.name} <span>${count} / ${total}</span>`,hue:part.hue,
    show,complete:count===total};
}
