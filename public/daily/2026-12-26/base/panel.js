import {spots} from "./controls.js";
import {focusName} from "./weather.js";

export const icon=name=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-'+name+'"/></svg>';
export const icons={flight:"fly",tower:"radar",studio:"camera",hangar:"garage",post:"book",power:"temp",field:"base"};
export const short={flight:"활주로",tower:"관제탑",studio:"사진관",hangar:"격납고",post:"우체국",power:"관측소"};
const button=(id,image,label,caption="",more="")=>'<button id="b-'+id+'" title="'+label+'" aria-label="'+label+'" '+more+'>'+icon(image)+caption+'</button>';
const tag=key=>'<i aria-hidden="true" id="b-wire-'+key+'"></i><button id="b-pin-'+key+'" aria-pressed="false">'+icon(icons[key])+short[key]+'</button>';
const rail=key=>'<button id="b-dock-'+key+'" data-b-zone="'+key+'" aria-pressed="false">'+icon(icons[key])+
  '<span><b>'+short[key]+'</b><small id="b-brief-'+key+'"></small></span></button>';
export const template=()=>`
  <div class="b-head">
    <div class="b-name">
      <h2 id="b-title">한파 기지</h2>
      <span class="b-caption">12월 26일의 바람을 따라</span>
    </div>
    <div class="b-tasks">
      <button id="b-train">${icon("train")}<span>한파 열차</span></button>
      <button id="b-sound" aria-label="기지 소리" aria-pressed="false" title="기지 소리 켜기">${icon("wave")}<span>소리</span></button>
      <button id="b-card" disabled aria-label="기지 엽서 저장" title="기지 엽서 저장">${icon("save")}<span>엽서</span></button>
    </div>
  </div>
  <div class="b-layout">
    <div class="b-stage">
      <div id="b-world" aria-busy="true">
        <canvas id="b-sky" width="1" height="1" aria-hidden="true"></canvas>
        <div id="b-frame" aria-hidden="true"></div>
        <canvas id="b-flakes" width="1" height="1" aria-hidden="true"></canvas>
        <div id="b-orbit" tabindex="0" role="group" aria-label="3D 기지 카메라" aria-describedby="b-keys"></div>
        <div class="b-corner">
          <div id="b-north" aria-hidden="true"><b>N</b><i></i></div>
          ${button("play","pause","기지 움직임 멈추기","","aria-pressed=true")}
        </div>
        <div id="b-plaque" aria-hidden="true" hidden>${icon("train")}<b id="b-arrival"></b><span id="b-arrival-time"></span></div>
        <div id="b-markers" hidden>${spots.map(tag).join("")}</div>
        <div id="b-loading"><span></span>기지 조립 중…</div>
        <div id="b-error" hidden><p>입체 모형을 열지 못했어요.<br>아래 건물과 열차는 그대로 이용할 수 있어요.</p><button id="b-retry">간단한 모형으로 다시 열기</button></div>
      </div>
      <div class="b-tools" role="group" aria-label="기지 카메라 도구">
        ${button("home","base","기지 전경 보기","전경")}
        ${button("pins","pin","건물 이름 표시","이름","aria-pressed=false")}
        <div class="b-divider"></div>
        ${button("left","left","왼쪽 시점")}
        ${button("right","right","오른쪽 시점")}
        ${button("minus","minus","축소")}
        ${button("plus","plus","확대")}
        ${button("reset","reset","처음 구도")}
      </div>
    </div>
    <div id="b-board">
      <section class="b-brief" aria-labelledby="b-here">
        <div class="b-topline"><span id="b-symbol"></span><h3 id="b-here"></h3><span id="b-number"></span></div>
        <p id="b-tip"></p>
        <a id="b-action" href="#base/train/1"></a>
      </section>
      <section id="b-ride" aria-label="한파 열차 퀴즈" hidden>
        <div class="b-topline">${icon("train")}<span id="b-count"></span><button id="b-exit">내리기 ${icon("close")}</button></div>
        <div id="b-stops" role="group" aria-label="정거장 선택"></div>
        <div id="b-seat" tabindex="-1"></div>
      </section>
      <section id="b-readout" aria-label="기상청 정시 관측">
        <div class="b-site">
          <button id="b-search" title="관측 지점 바꾸기" aria-haspopup="dialog">${icon("pin")}<span id="b-place"></span>${icon("down")}</button>
          <div class="b-days" role="group" aria-label="관측일 선택"><button id="b-d25">25일</button><button id="b-d26">26일</button></div>
        </div>
        <dl class="b-values">
          <div><dt>기온</dt><dd id="b-air"></dd></div>
          <div><dt>체감온도</dt><dd id="b-feel"></dd></div>
          <div><dt>바람</dt><dd id="b-wind"></dd></div>
        </dl>
        <p id="b-diff"></p>
        <div class="b-clock">
          ${button("earlier","left","한 시간 전")}
          <label for="b-hour" id="b-time"></label>
          <input type="range" min="0" max="23" value="7" id="b-hour" aria-label="관측 시각">
          ${button("later","right","한 시간 후")}
        </div>
        <a id="b-map">${icon("globe")}이 시각 지도 ${icon("right")}</a>
      </section>
    </div>
    <div id="b-compare-row" hidden></div>
    <div class="b-dock" aria-label="건물 선택" role="group">${spots.map(rail).join("")}</div>
  </div>
  <a id="b-hearth" href="#hearth">
    <img src="art/hearth.webp" width="1200" height="720" alt="" loading="lazy" decoding="async">
    <span><b>${icon("bolt")}한파 발전소</b><small id="b-heat-count">열여섯 마을 · 난방 전략</small></span>
    <span id="b-heat-label">첫 당직 시작</span>${icon("right")}
  </a>
  <a id="b-parcel" href="#post/1">
    <img src="art/post.webp" width="1200" height="720" alt="" loading="lazy" decoding="async">
    <span><b>${icon("mail")}바람 우체국</b><small id="b-pair"></small></span>
    <span id="b-send">한 곳 배달</span>${icon("right")}
  </a>
  <div id="b-manual">
    <span>${icon("orbit")}밀어서 회전 · 건물 버튼으로 이동</span>
    <a id="b-locker" href="#locker"><span id="b-save-state"></span>${icon("right")}</a>
  </div>
  <div id="b-detail"></div>
  <details class="b-note">
    <summary>조작 방법과 관측 자료</summary>
    <p id="b-keys">기지를 드래그해 돌리고 두 손가락을 벌려 확대하세요. 카메라에 키보드 초점을 두면 화살표로 회전하고 +와 −로 배율을 조절할 수 있어요. 0을 누르면 구도를 되돌립니다. 건물 이름을 켜거나 화면 아래 여섯 버튼으로 건물에 다가갈 수 있어요.</p>
    <p>소리를 켜면 바퀴가 레일 이음새를 지나는 소리와 날씨에 따라 달라지는 바람 소리가 납니다. 모형을 멈추면 배경음이 멈추고 정거장과 퀴즈 효과음만 들려요. 다른 화면으로 이동하면 소리가 꺼집니다.</p>
    <p>관측값은 기상청의 2026년 12월 25~26일 매 정시 자료입니다. ${focusName.power}의 노란 표시가 기온, 파란 표시가 체감온도예요. 바람은 불어오는 방향을 표시해요. 기록이 없는 값은 채우지 않아요. 풍향이나 풍속이 없으면 모형에 바람을 넣지 않습니다.</p>
    <p>눈, 산, 건물, 열차, 시간대별 조명은 기지를 위해 만든 장면이에요. 풍차의 회전 속도와 풍향 자루 움직임에는 선택한 관측소의 바람을 반영했어요. 열차는 전국의 기록 여섯 가지를 시간순으로 연결한 가상의 여행입니다.</p>
    <p>비행과 관제탑, 사진관, 발전소에서 얻은 기록을 이 브라우저에서 불러옵니다. 열차 답안은 탭에서 페이지를 새로 열 때까지 남아요. 엽서는 지금 화면과 내 기록을 담은 이미지예요. 공유 링크와 QR에는 장소, 시각, 건물 또는 정거장 번호만 담아요.</p>
    <p><a id="b-source" target="_blank" rel="noreferrer">이 시각 기상청 관측표 ${icon("arrow")}</a></p>
  </details>
  <p id="b-live" role="status" class="sr"></p>`;
