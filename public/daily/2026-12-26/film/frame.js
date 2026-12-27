import {chapters,filmName,series,length} from "./book.js";
import {time} from "../model.js";

const paths={
  mute:'<path d="M3 9h4l5-5v16l-5-5H3Z M16 9l6 6m-6 0 6-6"/>',
  enlarge:'<path d="M3 10V4h6M3 14v6h6m12-6v6h-6m6-10V4h-6"/>',
  shrink:'<path d="M9 4v6H3m6 10v-6H3m12-10v6h6m-6 10v-6h6"/>',
  previous:'<path d="M6 5v14M19 5 9 12l10 7Z"/>',
  next:'<path d="M18 5v14M5 5l10 7-10 7Z"/>',
  quiz:'<path d="M5 3h14a2 2 0 012 2v11a2 2 0 01-2 2h-5l-4 3v-3H5a2 2 0 01-2-2V5a2 2 0 012-2Zm5 5a2.1 2.1 0 014.2 0c0 1.8-2.2 1.4-2.2 3m0 3h.01"/>',
  caption:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M6 11h2m4 0h6M6 15h6m4 0h2"/>',
  ticket:'<path d="M2 5h20v4.5c-3 0-3 5 0 5V19H2v-4.5c3 0 3-5 0-5ZM15 5v2m0 4v2m0 4v2"/>',
  waiting:'<path d="M20 12a8 8 0 1 1-8-8"/>'
};
export const icon=key=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+
  (paths[key]||'<use href="#i-'+key+'"/>')+'</svg>';
export const el=key=>document.getElementById("cf-"+key);
export const two=n=>String(n).padStart(2,"0");
export const number=t=>Math.min(length,Math.max(0,Math.floor(t||0)));
export const stamp=t=>Math.floor(number(t)/60)+":"+two(number(t)%60);
export const still=(ch,tall=false)=>"art/film-"+ch.cover+(tall?"-v":"")+".webp";
const button=(id,image,label,more="")=>'<button id="cf-'+id+'" aria-label="'+label+'" title="'+label+'" '+more+'>'+icon(image)+'</button>';

function cuts(){
  return chapters.map(ch=>`<button data-cut="${ch.index}">
    <span class="cf-still"><img alt="" decoding="async" src="${still(ch)}" width="960" height="540"><b>${two(ch.n)}</b></span>
    <span class="cf-desc"><strong>${ch.title}</strong><small>${ch.place} · ${time(ch.hour)}</small></span>
    <span class="cf-endpoint"><span>${stamp(ch.start)}</span><i></i></span><em class="sr">장면 선택</em>
  </button>`).join("");
}
function cinema(){
  return `<div id="cf-cinema" role="group" aria-label="극장 재생기">
    <div id="cf-image">
      <img id="cf-cover" alt="">
      <video id="cf-video" muted playsinline preload="none" aria-label="${filmName}" aria-describedby="cf-voice-note">
        <track kind="captions" srclang="ko" label="음악과 효과음" src="film/sound.vtt">
      </video>
      <button id="cf-screen" tabindex="-1">
        <span id="cf-launch">${icon("play")}</span>
        <span id="cf-front"><b></b><small></small></span><span id="cf-verb" class="sr">영상 재생</span>
      </button>
      <button id="cf-switch" hidden></button>
      <div id="cf-error" hidden>
        <strong>영상이 열리지 않았어요</strong>
        <p>그림으로 여섯 장면을 보거나 다시 재생해 보세요.</p>
        <div><button id="cf-retry">${icon("reset")}다시 시도</button>
        <button id="cf-silent">${icon("book")}그림으로 보기</button></div>
      </div>
    </div>
    <div id="cf-player">
      <div class="cf-rail">
        <div id="cf-line"><i></i>${chapters.slice(1).map(ch=>'<b style="left:'+100*ch.start/length+'%"></b>').join("")}</div>
        <input id="cf-seek" type="range" min="0" max="72" step=".1" value="0" aria-label="영상 위치">
      </div>
      <div class="cf-deck">
        ${button("prev","previous","이전 장면")}
        ${button("play","play","재생","aria-keyshortcuts='K'")}
        ${button("next","next","다음 장면")}
        <span class="cf-clock"><span id="cf-time">0:00</span><span class="cf-span"> / 1:12</span></span>
        ${button("sound","mute","소리 켜기","aria-keyshortcuts='M'")}
        ${button("cc","caption","소리 자막","aria-pressed='false'")}
        ${button("full","enlarge","전체 화면","aria-keyshortcuts='F'")}
      </div>
      <p id="cf-noises" hidden></p>
    </div>
    <div id="cf-prompt"></div>
  </div>`;
}

export function layout(){
  return `<div class="cf-top">
    <div class="cf-brand">
      <span>${icon("film")}${series}<span>72초</span></span>
      <h2 id="cf-title">${filmName}</h2>
    </div>
    <div class="cf-tools">
      <button id="cf-mode" aria-pressed="false" aria-describedby="cf-help">
        ${icon("quiz")}퀴즈 상영<i aria-hidden="true"></i>
      </button>
      <button id="cf-ticket" aria-haspopup="dialog">${icon("ticket")}<span>기념표</span><b id="cf-points" hidden></b></button>
    </div>
  </div>
  <div id="cf-help" class="sr">퀴즈 상영을 켜면 여섯 장면에서 한 번씩 영상이 멈춰요. 정답을 고르거나 건너뛰고 이어 보세요.</div>
  <div id="cf-room">
    ${cinema()}
    <section id="cf-list" aria-label="여섯 장면">
      <div class="cf-row"><h3>장면 선택</h3><b id="cf-num"></b><button id="cf-read" aria-haspopup="dialog">${icon("book")}글로 보기</button></div>
      <div id="cf-cuts">${cuts()}</div>
    </section>
    <div id="cf-step">
      <div><span id="cf-tag"></span><h3 id="cf-chapter"></h3></div>
      <a id="cf-enter"></a>
    </div>
    <div id="cf-track" hidden>
      <div><span id="cf-hint"></span><span id="cf-punches" aria-hidden="true"></span></div>
      <button id="cf-pick" aria-haspopup="dialog"></button>
    </div>
  </div>
  <div id="cf-lower">
    <section class="cf-lines" aria-labelledby="cf-what">
      <h3 id="cf-what"></h3>
      <div id="cf-transcript"></div>
      <div id="cf-actions">
        <button id="cf-script" aria-haspopup="dialog">${icon("book")}전체 해설</button>
        <a id="cf-link"></a>
        <a id="cf-programme" href="film/">${icon("save")}영상 저장 · 인쇄</a>
        <button id="cf-again" hidden>${icon("reset")}퀴즈 다시 풀기</button>
      </div>
    </section>
    <section id="cf-places" aria-labelledby="cf-location">
      <div class="cf-row">
        <h3 id="cf-location">같은 시각의 관측</h3>
        <button id="cf-pin" aria-haspopup="dialog">${icon("pin")}<span id="cf-place"></span>${icon("down")}</button>
      </div>
      <p id="cf-other" hidden>고른 지점으로 비교하고 있어요. <button id="cf-reset">장면 따라가기</button></p>
      <table id="cf-data"></table>
      <div id="cf-sources"></div>
    </section>
  </div>
  <div class="cf-note">
    <p id="cf-voice-note">배경 음악과 효과음만 나옵니다. 해설과 관측값은 글로도 볼 수 있어요.</p>
    <p>기상청의 2026년 12월 25·26일 정시 관측을 사용했습니다. 영하는 기온이 0°C 미만인 경우입니다.
    기지와 열차, 건물, 소포의 이동과 비행 결과는 게임 속 표현입니다.
    <button id="cf-about">자료와 출처 ${icon("right")}</button></p>
    <p>음악 〈구름 사이로〉 · 지형 NOAA NCEI ETOPO 2022 · Po-Mato</p>
  </div>
  <div id="cf-speech" class="sr" role="status"></div>
  <dialog id="cf-pages" aria-labelledby="cf-pages-title"></dialog>
  <dialog id="cf-pass" aria-labelledby="cf-pass-title"></dialog>`;
}
