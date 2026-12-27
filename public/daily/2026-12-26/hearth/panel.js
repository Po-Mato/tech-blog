import {names,order} from "./weather.js";

const shapes={
  house:'<path d="m2 11 10-8 10 8m-17-2v12h14V9M9.5 21v-7h5v7M16 6V3h3v6"/>',
  sprout:'<path d="M12 21V11C12 5 17 3 22 3c-1 7-4 9-10 9Zm0 5C5 17 3 14 2 8c6 0 10 3 10 8Zm-8 5h16"/>',
  flame:'<path d="M12 22c5 0 8-3.2 8-7.6 0-3.3-1.8-6.1-4.5-8.2.5 3.2-.9 4.9-2 5.4.7-4.4-1.8-7.6-5-10.1C10 8.4 4 9.1 4 14.7 4 18.7 7 22 12 22Z"/><path d="M11 21c-2.8-1.7-2.2-4.9.6-7.1-.2 2.2 3.5 2.4 2.6 6.6"/>',
  battery:'<rect x="2" y="6" width="18" height="12" rx="3"/><path d="M23 10v4M6 9v6m5-6v6m5-6v6"/>',
  letter:'<rect x="2" y="4" width="20" height="16" rx="2.4"/><path d="m3 6 9 7 9-7M4 18l5-5m11 5-5-5"/>',
  bulb:'<path d="M9 17c0-4-4.2-4.2-4.2-9.1a7.2 7.2 0 0 1 14.4 0c0 4.9-4.2 5.1-4.2 9.1Zm.3 3h5.4m-4 2.2h2.6"/>',
  undo:'<path d="m8 3-6 6 6 6M3 9h11a7 7 0 0 1 7 7v4"/>',
  redo:'<path d="m16 3 6 6-6 6M21 9H10a7 7 0 0 0-7 7v4"/>',
  star:'<path d="m12 2 3 6.6 7 1-5 5.1 1.3 7.1L12 18.3l-6.3 3.5L7 14.7 2 9.6l7-1Z"/>',
  award:'<path d="m8 13-3 9 7-3 7 3-3-9"/><circle cx="12" cy="8" r="6.5"/>',
  crown:'<path d="M4 18 2 6l6 5 4-8 4 8 6-5-2 12ZM5 21h14"/>',
  sound:'<path d="M3 9v6h4l5 4V5L7 9H3Zm13-1c2 2 2 6 0 8m3-12c4 3 4 13 0 16"/>',
  mute:'<path d="M3 9v6h4l5 4V5L7 9H3Zm13 0 6 6m0-6-6 6"/>',
  fullscreen:'<path d="M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6"/>',
  shrink:'<path d="M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6"/>',
  help:'<circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 1 1 4.6 2.5c-1.6 1-1.6 1.7-1.6 2.5m0 3h.01"/>',
  tool:'<path d="m20 7-4 4-3-3 4-4a6 6 0 0 0-7.8 7.8L3.1 18a2.2 2.2 0 1 0 3.1 3.1l6.2-6.2A6 6 0 0 0 20 7Z"/>'
};
export const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" class="icon">'+
  (shapes[name]??'<use href="#i-'+name+'"/>')+'</svg>';
export const icons=["house","sprout","train"];
export const $=name=>document.getElementById("ht-"+name);
export const text=(id,v)=>{$(id).textContent=v};
export const set=(id,v)=>{$(id).innerHTML=v};
export const label=(node,title)=>{node.setAttribute("aria-label",title);node.title=title};
export const pressed=(node,on)=>node.setAttribute("aria-pressed",String(on));
const button=(id,image,title,txt="")=>'<button id="ht-'+id+'" title="'+title+'" aria-label="'+title+'">'+icon(image)+(txt?'<span>'+txt+'</span>':"")+'</button>';
const stageButton=(i)=>'<button type="button" id="ht-site-'+i+'" data-ht-site="'+i+'" aria-pressed="false"><span></span></button>';
const iconFor=i=>icon(icons[i]);
const stock=i=>'<button type="button" data-ht-out="'+i+'" id="ht-out-'+i+'" aria-pressed="false">'+
  '<span class="ht-building"><b>'+iconFor(i)+names[i]+'</b><span id="ht-send-'+i+'"></span></span>'+
  '<span class="ht-balance" id="ht-balance-'+i+'"></span>'+
  '<span aria-hidden="true" class="ht-gauge" id="ht-gauge-'+i+'">'+Array(9).fill("<i></i>").join("")+'</span>'+
  '<span class="ht-math" id="ht-math-'+i+'"></span></button>';
export const starLine=n=>'<span class="ht-stars" aria-label="별 '+n+'개" role="img">'+
  order.map(i=>'<i class="'+(n>i?"won":"")+'">'+icon("star")+'</i>').join("")+'</span>';

export function template(){
  return `<header class="ht-header">
    <div class="ht-brand"><h2 id="ht-title">한파 발전소</h2>
      <button id="ht-stars" class="ht-amber" data-ht-act="letters"></button></div>
    <div class="ht-heading-tools">
      ${button("book","booklet","이야기 목록","이야기")}
      ${button("free","globe","자유 교대","자유")}
      ${button("sound","mute","발전소 소리")}
    </div>
  </header>
  <div id="ht-alert" hidden></div>
  <div class="ht-grid">
    <section class="ht-scene" aria-label="발전소 전경과 관측 기록">
      <div class="ht-line">
        <button id="ht-route" aria-label="이야기 선택"><span id="ht-level"></span>${icon("down")}</button>
        <div id="ht-time"></div>
        <button id="ht-score" aria-label="불빛 점수와 별 기준">${icon("bulb")}<span></span></button>
      </div>
      <div id="ht-world" aria-busy="true" role="group" aria-label="발전소 마을">
        <canvas id="ht-sky" width="1" height="1" aria-hidden="true"></canvas>
        <div id="ht-view" aria-hidden="true"></div>
        <canvas id="ht-sparks" width="1" height="1" aria-hidden="true"></canvas>
        <div id="ht-markers">${order.map(stageButton).join("")}</div>
        <div id="ht-loading">작은 마을을 불러오고 있어요</div>
        <div id="ht-error" hidden><span>입체 장면을 열지 못했어요.<br>아래 배분판으로도 진행할 수 있어요.</span><button id="ht-retry">장면 다시 열기</button></div>
        <div class="ht-corners"><div>${button("motion","pause","마을 움직임 멈추기")}${button("tune","mute","발전소 소리")}</div>${button("focus","fullscreen","발전소에 집중")}</div>
        <div id="ht-earned" hidden aria-hidden="true"></div>
      </div>
      <button id="ht-current">
        <span>기온 <b id="ht-air"></b></span><span>체감 <b id="ht-feel"></b></span>
        <span>바람 <b id="ht-wind"></b></span>${icon("info")}
      </button>
      <div class="ht-hours"><div id="ht-skyline"></div>
        <button id="ht-list">${icon("clock")}전체 시간표${icon("right")}</button>
      </div>
    </section>
    <section id="ht-desk" aria-labelledby="ht-command">
      <h3 class="sr" id="ht-command">열 배분판</h3>
      <div id="ht-control">
        <div id="ht-duties"></div>
        <div id="ht-supply">
          <b id="ht-power"></b>
          <span id="ht-watts"></span>
          ${button("help","help","게임 방법","방법")}
        </div>
        <div id="ht-brief"></div>
        <div id="ht-stock" role="group" aria-label="열을 먼저 보낼 건물 선택">
          ${order.map(stock).join("")}
        </div>
        <div id="ht-optional">
          <button id="ht-flip" aria-pressed="false">${icon("swap")}<span>둘째 바꾸기</span></button>
          <button id="ht-bank" aria-pressed="false">${icon("battery")}<span></span></button>
        </div>
        <div id="ht-message"></div>
        <div id="ht-advisor" hidden></div>
        <div class="ht-main">
          ${button("undo","undo","한 시간 되돌리기")}
          <button id="ht-send" disabled>열 보내기</button>
          ${button("tip","bulb","이번 시간 힌트","힌트")}
        </div>
        <div class="ht-shortcuts">
          ${button("redo","redo","다시 실행","다시 실행")}
          ${button("reset","reset","처음부터 시작","처음부터")}
          ${button("agenda","list","시간표 보기","시간표")}
        </div>
      </div>
      <div id="ht-result" hidden tabindex="-1"></div>
      <div id="ht-watch" hidden tabindex="-1"></div>
    </section>
    <aside id="ht-mail" aria-labelledby="ht-episode">
      <div><span class="ht-kicker" id="ht-subject"></span><h3 id="ht-episode"></h3><p id="ht-story"></p></div>
      <div id="ht-focus-note"></div>
    </aside>
    <div id="ht-review" hidden></div>
    <section class="ht-links" aria-label="발전소 기록">
      <div id="ht-personal"></div>
      <a href="#base" id="ht-base">${icon("base")}한파 기지${icon("right")}</a>
      <a href="#map" id="ht-map">${icon("pin")}관측 지도${icon("right")}</a>
      <button id="ht-rule">${icon("book")}게임 규칙${icon("right")}</button>
    </section>
  </div>
  <p id="ht-origin">2026년 12월 25~26일 기상청 관측값을 사용합니다. 마을·인물·발전량과 난방 규칙은 게임을 위한 설정입니다.</p>
  <div class="sr" role="status" id="ht-spoken"></div>
  <dialog id="ht-dialog" aria-labelledby="ht-dialog-title">
    <div class="ht-dialog-header"><button id="ht-dialog-back" aria-label="이전 화면" hidden>${icon("back")}</button>
      <h3 id="ht-dialog-title"></h3>${button("close","close","닫기")}</div>
    <div id="ht-page"></div>
  </dialog>`;
}
