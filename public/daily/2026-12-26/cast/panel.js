import {time} from "../model.js";
import {duration,stops,second,trains} from "./story.js";
import {liveries} from "./train.js";

export const el=key=>document.getElementById("cs-"+key);
export const icon=id=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-${id}"/></svg>`;
export const press=(a,yes)=>a.setAttribute("aria-pressed",String(yes));
const sound=`<svg viewBox="0 0 24 24" class="icon" aria-hidden="true">
  <path d="M12 3 5 8H2v8h3l7 5Z"/>
  <path class="cs-yes" d="M16 8q4 4 0 8 M19 5q7 7 0 14"/>
  <path class="cs-no" d="m16 9 6 6m0-6-6 6"/>
</svg>`;
const choices=(items,fn)=>items.map(fn).join("");
const times=Array.from({length:24},(_,i)=>time(i));
function controls(){
  return `<div class="cs-deck" id="cs-deck">
    <button id="cs-play" aria-label="재생">${icon("play")}${icon("pause")}${icon("reset")}</button>
    <input id="cs-seek" type="range" min="0" max="${duration}" step="0.1" value="0" aria-label="영상 재생 위치">
    <span id="cs-time">00 / 16</span>
    <button id="cs-sound" aria-label="배경 음악" aria-pressed="true">${sound}</button>
    <button id="cs-expand" aria-haspopup="dialog" aria-label="크게 보기" title="크게 보기"><svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 10V4h6M14 4h6v6M4 14v6h6m10-6v6h-6"/></svg></button>
    <button id="cs-shrink" aria-label="크게 보기 닫기" title="크게 보기 닫기" hidden>${icon("close")}</button>
  </div>`;
}
function player(){
  return `<div id="cs-screen">
    <div id="cs-canvas-wrap">
      <canvas id="cs-canvas" width="720" height="1280" aria-hidden="true"></canvas>
      <button id="cs-toggle" aria-label="영상 재생" aria-describedby="cs-summary" tabindex="-1"><span>${icon("play")} 재생</span></button>
      <p id="cs-lost" hidden>이 브라우저에서는 그림을 그릴 수 없어요. 아래에서 장면별 수치를 확인하세요.</p>
    </div>
    ${controls()}
  </div>`;
}
function palette(){
  return `<div class="cs-trains" role="group" aria-label="열차 색">
    <b>열차 색</b>
    ${choices(trains,(name,i)=>`<button data-cs-paint="${i}" style="--paint:${liveries[i][1]}"><i>${icon("checkmark")}</i>${name}</button>`)}
  </div>`;
}
function selector(){
  return `<div class="cs-select">
    <button id="cs-place" title="관측소 바꾸기">${icon("pin")}<b id="cs-name"></b>${icon("down")}</button>
    <button id="cs-start" hidden>${icon("reset")}처음부터 듣기</button>
    <label class="cs-clock" id="cs-choose-hour">${icon("clock")}<select id="cs-hour" aria-label="12월 26일 관측 시각">${choices(times,(h,i)=>`<option value="${i}">${h}</option>`)}</select>${icon("down")}</label>
    <div id="cs-kind" class="cs-metric" role="group" aria-label="영상에 표시할 값">
      <button id="cs-feel" title="체감온도">체감<span>온도</span></button><button id="cs-temp">기온</button>
    </div>
  </div>`;
}
function cuts(){
  return `<section id="cs-list" class="cs-list" aria-labelledby="cs-steps">
    <div class="cs-bar">
      <h3 id="cs-steps">장면 선택</h3>
      <button id="cs-cold">${icon("temp")}<span id="cs-shortcut"></span>${icon("right")}</button>
    </div>
    <ol id="cs-cuts">${choices(stops,(name,i)=>`<li>
      <button data-cs-cut="${i}" title="${name} · ${i*second}초로 이동">
        <span class="cs-when">0:${String(i*second).padStart(2,"0")}</span>
        <span class="cs-info" id="cs-read-${i}"><span><b></b><strong></strong></span><small></small></span>
        ${icon("play")}
      </button>
    </li>`)}
    </ol>
  </section>`;
}
function programme(){
  return `<div id="cs-programmes" role="group" aria-label="연주 순서 선택" hidden></div>
    <div id="cs-conductor" hidden>
      <button id="cs-previous-song" aria-label="이전 곡으로 이동">${icon("left")}</button>
      <div aria-live="polite" aria-atomic="true"><strong id="cs-artist"></strong><span id="cs-index"></span></div>
      <button id="cs-following-song" aria-label="다음 곡으로 이동">${icon("right")}</button>
      <button id="cs-morning">${icon("play")}07시<span id="cs-chord"></span><span class="sr">부터 듣기</span></button>
    </div>
    <section id="cs-setlist" aria-labelledby="cs-set-name" hidden>
      <h3 id="cs-set-name"></h3><p id="cs-set-intro"></p>
      <div class="cs-columns" aria-hidden="true"><b>아침 7시</b><i>25일</i><i>26일</i><i>기온차</i></div>
      <ol id="cs-tracks" aria-label="지점을 누르면 이 곡부터 이어 듣기"></ol>
      <div class="cs-recital-tools">
        <button id="cs-restart">${icon("reset")}첫 곡부터 듣기</button>
        <button id="cs-solo">이 곡 악보·음원${icon("right")}</button>
      </div>
    </section>`;
}
function collection(){
  return `<section id="cs-library" aria-labelledby="cs-library-title">
    <div>
      <h3 id="cs-library-title">열두 시를 지나 <span>기온 오르골 97곡</span></h3>
      <p>25일과 26일의 같은 시각을 한 박에 담았어요. 악보집의 QR을 누르면 해당 지점의 연주가 열립니다.</p>
    </div>
    <div class="cs-bundle">
      <a id="cs-volume" href="art/musicbox.pdf" download="열두 시를 지나-악보집.pdf">
        ${icon("save")}<span>악보집 99쪽<small>PDF · 5.5 MB</small></span></a>
      <a id="cs-album-file" href="art/musicbox.zip" download="열두 시를 지나-97곡.zip">
        ${icon("save")}<span>전곡 받기<small>ZIP · 30 MB</small></span></a>
    </div>
    <p>전곡 파일에는 악보집, 음원, 두 날짜로 나눈 MIDI와 기온표가 들어 있어요. PC에서 압축을 풀고 <b>index.html</b>을 열면 인터넷 없이도 악보를 따라 연주가 이어집니다.</p>
  </section>`;
}
export function panel(){
  return `<div class="cs-editor">
    <div class="cs-top">
      <h2 id="cs-title">${icon("train")}우리 동네 16초</h2>
      <a id="cs-map">${icon("globe")}지도<span>에서 보기</span>${icon("right")}</a>
      <div id="cs-switch" role="group" aria-label="영상 종류">
        <button id="cs-report">${icon("film")}관측 요약</button>
        <button id="cs-music"><svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><circle cx="5.5" cy="18" r="3"/><circle cx="17.5" cy="15" r="3"/><path d="M8.5 18V6l12-3v12m-12-5 12-3"/></svg>기온 오르골</button>
        <button id="cs-recital"><svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="M3 5h17M3 11h9m-9 6h6M16 10l6 5-6 5Z"/></svg>이어 듣기</button>
      </div>
    </div>
    ${selector()}
    ${programme()}
    <div id="cs-slot">${player()}</div>
    <dialog id="cs-large" aria-label="우리 동네 16초 크게 보기"></dialog>
    ${palette()}
    ${cuts()}
    <section id="cs-score" hidden></section>
    <div class="cs-actions">
      <button id="cs-link">${icon("share")}링크 공유</button>
      <button id="cs-save" aria-haspopup="dialog">${icon("save")}영상<span>·엽서</span> 저장</button>
    </div>
    <p id="cs-summary" class="sr" aria-live="polite"></p>
  </div>
  ${collection()}
  <div id="cs-calendar"></div>
  <div class="cs-notes">
    <p>기상청 도시별 관측을 바탕으로 만든 영상입니다. 배경은 지역을 떠올리며 그린 삽화입니다. 풍경과 열차는 실제 시야나 운행 정보와 관계가 없습니다.</p>
    <p>기온과 체감온도의 순위를 따로 계산했어요. 값이 없는 곳은 빼고 같은 값에는 같은 순위를 줍니다. 가장 추운 시각은 남아 있는 정시 관측에서만 찾았어요.</p>
    <p>기온 오르골은 기온 0~1.9°C에 도5를 배정하고 2°C 구간마다 도·레·미·솔·라 음계를 한 칸씩 옮겨요. 예를 들어 −0.1°C는 라4가 돼요. 각 시각의 25일 음은 왼쪽, 26일 음은 오른쪽에서 더 크게 들려요. MIDI에는 두 날짜의 선율만 들어 있어요.</p>
    <p>음악 〈다음 역은 겨울〉 · 기온 오르골 〈열두 시를 지나〉 · 그림과 음악 Po-Mato</p>
    <nav aria-label="더 알아보기"><a id="cs-prev" target="_blank" rel="noreferrer">25일 관측표${icon("arrow")}</a><a id="cs-now" target="_blank" rel="noreferrer">26일 관측표${icon("arrow")}</a>
      <a id="cs-compare">이틀 지도${icon("right")}</a><a href="#film/1">한파 극장${icon("right")}</a></nav>
  </div>
  <dialog id="cs-dialog" aria-labelledby="cs-dialog-title"></dialog>`;
}
