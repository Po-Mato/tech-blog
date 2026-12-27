import {icon,$,set,label,pressed,text,hide,readout,coord,nameOf,clock,met,titleOf,
  correction,placement,span,difference,references,wind,hour} from "./labels.js";
import {settings} from "./fall.js";

const path=shape=>'<svg viewBox="0 0 24 24" aria-hidden="true" class="icon">'+shape+'</svg>';
const badge=path('<path d="M4 6h16l2 5-2 7H4l-2-7Zm.5 1 7.5 6 7.6-6"/><path d="M7 3h10M8 21h8"/>');
const people=path('<circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 6 0 0 1 14 0v2m1-17a4 4 0 0 1 0 8m2 2a6.5 6 0 0 1 3 5v2"/>');
const pack=path('<path d="M2.5 7 12 2l9.5 5v10L12 22l-9.5-5ZM12 22V12L2.5 7M12 12l9.5-5M7 4.5l9.6 5V14"/>');
const pin=path('<path d="m4 11 8 8 8-8m-8 8V3"/>');
const finger=path('<rect x="3" y="5" width="18" height="14" rx="2" ry="2"/><path d="M10 15V9l5 3Z"/>');
const zoom=path('<circle cx="10" cy="10" r="7.4"/><path d="m16 16 6 6M7 10h6m-3-3v6"/>');
const frame=path('<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-3v10l-6-3"/>');
const expand=icon("fullscreen");
const controls=[["left","서쪽",-1,0],["up","북쪽",0,-1],["down","남쪽",0,1],["right","동쪽",1,0]];
export const moves=controls.map(([key,,dx,dz])=>[key,dx,dz]);

function chute(idx){
  const ink=["#ff6b5b","#00cca5","#ffb52f"][idx],radius=[20,17.5,14][idx];
  return `<svg viewBox="0 0 48 48" aria-hidden="true" class="pc-chute">
    <g transform="translate(24 4) scale(${radius/20} 1)" stroke-linejoin="round">
      <path d="M-20 21Q-19 0 0 0T20 21Q16 18 12 21Q6 18 0 21Q-7 18-12 21Q-16 18-20 21Z" fill="${ink}"/>
      <path d="M-12 21Q-11 4 0 0 11 4 12 21Q6 18 0 21Q-6 18-12 21Z" fill="#fff6de"/>
      <path d="M-3.2 20Q-3.6 4 0 0 3.6 4 3.2 20L0 21Z" fill="${ink}"/>
      <path d="M-19.4 20.8 -4 33 -11.8 20.7M11.8 20.7 4 33 19.4 20.8M0 21v12" fill="none" stroke="#c6def9" stroke-width="1.34"/>
    </g>
    <rect width="12" height="9" x="18" y="36" rx="1.3" fill="#ffbd57"/><path d="M24 36v9" stroke="#a93622" stroke-width="2"/>
    </svg>`;
}
const small=(id,name,svg,on="")=>`<button id="pc-${id}" class="pc-tool" aria-label="${name}" title="${name}" ${on}>${svg}</button>`;

export function buildPanel(){
  set("app",`
    <div class="pc-head">
      <h2 id="pc-title">${badge}바람 우체국</h2>
      <div class="pc-actions">
        ${small("restore","기본 화면으로",icon("shrink"))}
        <button id="pc-match" aria-haspopup="dialog">${people}<span id="pc-kind">혼자 · 2인</span>${icon("down")}</button>
        <button id="pc-routes" aria-haspopup="dialog">${icon("array")}코스</button>
        <button id="pc-help" aria-haspopup="dialog" aria-label="게임 방법">${icon("help")}<span>방법</span></button>
        ${small("sound","소리 켜기",icon("mute"),'aria-pressed="false"')}
      </div>
    </div>
    <p id="pc-warning" role="alert" hidden></p>
    <div id="pc-duel" class="pc-duel" hidden>
      <b id="pc-compare"></b>
      <button id="pc-opponent">${finger}친구 기록 보기</button>
    </div>
    <div id="pc-sport">
      <div class="pc-scene">
        <div class="pc-strip">
          <button id="pc-route" aria-haspopup="dialog"><span id="pc-route-name"></span>${icon("down")}</button>
          <h3 id="pc-where" tabindex="-1"></h3>
          <div id="pc-points"></div>
        </div>
        <div id="pc-field" role="group" aria-label="소포 투하장" aria-describedby="pc-instructions">
          <canvas id="pc-back" aria-hidden="true"></canvas><div id="pc-surface" aria-hidden="true"></div>
          <canvas id="pc-front" aria-hidden="true"></canvas>
          <div id="pc-pad" tabindex="0" role="group" aria-label="투하 지점 조정" aria-describedby="pc-instructions pc-location" aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Space"></div>
          <div id="pc-tools">
            ${small("zoom","조준 화면 확대",zoom)}
            ${small("follow","소포 따라가기",frame)}
            ${small("motion","배경 움직임 멈추기",icon("pause"))}
            ${small("screen","게임 화면 크게",expand)}
          </div>
          <div id="pc-loading">우체국 문을 여는 중…</div>
          <div id="pc-error" hidden>마을을 그리지 못했어요.<button id="pc-retry">다시 불러오기</button></div>
          <span id="pc-pulse" hidden></span>
          <p id="pc-instructions" class="sr">눈밭을 누르거나 방향키로 투하 지점을 바꿔요. 한 번에 25cm, Shift와 함께 누르면 1m씩 움직여요. 스페이스를 누르면 소포를 놓아요.</p>
        </div>
        <div id="pc-weather"></div>
      </div>
      <section id="pc-controls" aria-label="배송 조작">
        <div class="pc-top"><strong id="pc-leg"></strong><span id="pc-attempt"></span></div>
        <div id="pc-aim">
          <p id="pc-line"></p>
          <div class="pc-menu"><strong>낙하산</strong><small>26일 낙하 시간</small></div>
          <div class="pc-canopies" role="group" aria-label="낙하산">
            ${settings.map((s,i)=>`<button id="pc-mode-${i}" data-canopy="${i}">${chute(i)}<span><b>${s.name}</b><small id="pc-duration-${i}"></small></span></button>`).join("")}
          </div>
          <div class="pc-adjust">
            <strong>투하 위치</strong><span id="pc-location" role="status"></span>
            <button id="pc-recall">${icon("reset")}25일 자리</button>
          </div>
          <div class="pc-arrows" role="group" aria-label="25cm씩 이동">
            ${controls.map(([k,d])=>`<button id="pc-${k}" data-step="${k}" aria-label="${d}으로 25cm">${pin}<span>${d[0]}</span></button>`).join("")}
          </div>
          <p id="pc-hint"></p>
          <button id="pc-release" class="pc-primary">${pack}소포 놓기</button>
        </div>
        <div id="pc-flight" hidden>
          <div id="pc-flight-live"><span>남은 높이</span><strong id="pc-height">16.0 m</strong></div>
          <div id="pc-meter" aria-hidden="true"><i></i></div>
          <p id="pc-flying" role="status"></p>
          <div class="pc-row">
            <button id="pc-pause">${icon("pause")}멈춤</button>
            <button id="pc-finish" class="pc-primary">결과 보기${icon("right")}</button>
          </div>
        </div>
        <div id="pc-receipt" hidden>
          <div id="pc-wrap-score"></div>
          <div id="pc-note"></div>
          <div id="pc-movie">
            ${small("play","낙하 다시 보기",icon("play"))}
            <label class="sr" for="pc-frame">낙하 다시 보기 시간</label>
            <input id="pc-frame" type="range" min="0" max="1000" value="1000" step="1">
            <span id="pc-time"></span>
          </div>
          <div id="pc-watch" hidden>
            <button id="pc-before">${icon("left")}이전</button>
            <strong id="pc-trial"></strong>
            <button id="pc-after">다음${icon("right")}</button>
          </div>
          <button id="pc-next" class="pc-primary"></button>
        </div>
      </section>
    </div>
    <section id="pc-pass" aria-labelledby="pc-pass-title" hidden>
      <div class="pc-letter">${icon("letter")}</div>
      <p>첫 번째 배송을 마쳤어요.</p>
      <h3 id="pc-pass-title" tabindex="-1">B에게 화면을 넘겨주세요.</h3>
      <p>A의 점수와 위치는 마지막에 공개됩니다.</p>
      <button id="pc-receive" class="pc-primary">B 차례 시작${icon("right")}</button>
    </section>
    <section id="pc-results" aria-labelledby="pc-conclusion" hidden></section>
    <div id="pc-under">
      <aside id="pc-source" aria-labelledby="pc-record">
        <div id="pc-record"></div>
        <div id="pc-data"></div>
      </aside>
      <div class="pc-bottom">
        <button id="pc-extra" aria-haspopup="dialog">${icon("wind")}내 동네로 만들기</button>
        <button id="pc-invite" aria-haspopup="dialog">${icon("share")}코스 링크</button>
        <button id="pc-start-over">${icon("reset")}다시 시작</button>
      </div>
      <p class="pc-endnote">기상청의 2026년 12월 25·26일 정시 관측을 활용한 게임입니다. 마을과 낙하 경로는 가상이며 기상 예측이나 실제 비행에 쓸 수 없습니다. <button id="pc-model">계산 방법</button></p>
      <p class="pc-endnote">바람 우체국은 한 판씩 즐기는 별도 게임입니다. 도전 링크로 성적을 남길 수 있어요. <a href="#locker">네 게임의 탐사 기록 ${icon("right")}</a></p>
    </div>
    <p class="sr" id="pc-spoken" role="status" aria-atomic="true"></p>
  `);
}

export function action(view){
  const {aim,leg,prior}=view;
  $("aim").classList.toggle("pc-correct",!!prior);
  const reference=placement(leg,aim);
  text("line",prior?`첫 소포 ${prior.points}점 · ${prior.stamp?"우표 획득":"우표를 놓쳤어요"}`:
    reference?"25일에 중앙을 맞힌 자리예요. 26일에도 통할까요?":"눈밭을 누르거나 화살표로 위치를 조절하세요.");
  const location=$("location");
  location.innerHTML=`<span aria-hidden="true">${coord(aim)}</span><span class="sr">${span(aim.x*25,aim.z*25)}</span>`;
  for(const i of [0,1,2])pressed($("mode-"+i),aim.mode===i);
  pressed($("recall"),reference);
  let hint=prior?correction(prior,aim):"중앙에 가까울수록 80점까지, 금빛 고리를 통과하면 20점을 더 받아요.";
  if(!prior&&reference)hint="가운데를 노리세요. 눈밭을 짚으면 드론이 움직여요.";
  if(prior?.points===100&&prior.error<=17)hint="이미 만점이에요. 동점이면 중앙에 더 가까운 소포가 남아요.";
  text("hint",hint);
}
function nextLine(view){
  const {last,attempt,kind,turn,phase,origin}=view;
  if(phase==="review")return icon("back")+(origin==="end"?"결과로 돌아가기":"친구에게 도전하기");
  if(!attempt)return "한 번 더 조준"+icon("right");
  if(!last)return "다음 배송"+icon("right");
  return (kind==="local"&&turn===0?"B에게 넘기기":"결과 보기")+icon("right");
}
function receipt(view){
  const {team,turn,leg,drop,prior,phase,aim,attempt,current}=view;
  const {points,error,old,ground,shift,stamp}=drop;
  const review=phase==="review";
  const word=points===100?"완벽한 배송":error>2900?"장외":ground===80?"중앙 도착":points>=75?"가까워요":"착지 완료";
  const air=stamp?"우표 +20":"우표 +0";
  const chosen=current.best[view.round]===drop;
  const best=review?`${nameOf(aim)} · ${coord(aim)} · ${chosen?"채택":"미채택"}`:
    prior?`이곳의 기록은 ${chosen?"두 번째":"첫 번째"} 소포 ${current.best[view.round].points}점이에요.`:
    points===100?"최고점이에요. 두 번째 소포로 거리를 더 줄여 보세요.":correction(drop);
  set("wrap-score",`<div><strong>${word}</strong>
    <span>착지 ${ground} <b>${air}</b></span></div><strong>${points}<small>점</small></strong>`);
  set("note",`<div class="pc-distances">
    <span>25일 오차 <b>${met(old)}</b></span><span>26일 오차 <b>${met(error)}</b></span>
    </div>
    <p>${shift?"착지점이 전날과 "+met(shift)+" 달라졌어요.":"두 날의 착지점이 같아요."} <b>${best}</b></p>`);
  showWatch(view);
  set("next",nextLine(view));
  text("spoken",`${review?team[turn]+" 다시 보기":word} · ${titleOf(leg)}, ${attempt+1}회, ${points}점, 26일 오차 ${met(error)}, ${air}. ${best}`);
}
function showWatch(view){
  const {phase,team,turn,index,slots}=view;
  hide("watch",phase!=="review");
  $("before").disabled=index===0;$("after").disabled=index+1===slots;
  text("trial",team[turn]+" · "+(index+1)+" / "+slots);
}
const title=view=>view.kind==="local"?view.team[view.turn]+" 차례":view.kind==="duel"?"친구 대결":"혼자 · 2인";
function courseHeader(view){
  const {course,leg,phase,current,kind,round,books,turn,attempt}=view;
  const review=phase==="review";
  const number=course.number?String(course.number).padStart(2,"0")+"번 코스":course.legs.length===1?"한 곳":"맞춤";
  text("route-name",number);
  label($("route"),number+" · "+course.title+" · 코스 선택");
  set("where",`${leg.station.name}<span>${hour(leg.hour)}</span>`);
  set("points",`<span class="sr">현재 점수 </span>${current.score}<small> / ${course.max}</small>`);
  text("leg",(review?view.team[turn]+" · ":kind==="local"?view.team[turn]+" · ":"")+course.title);
  text("attempt",`${round+1} / ${course.legs.length}곳 · ${attempt+1}차`);
  const duel=kind==="duel"&&!review;
  hide("duel",!duel);
  if(duel){
    text("compare","친구의 도전장 · "+books[1].score+"점");
    hide("opponent",!view.fresh);
  }
}
export function update(view){
  const {leg,phase,course}=view;
  $("app").dataset.phase=phase;$("app").dataset.kind=view.kind;
  $("app").dataset.step=view.index;$("app").dataset.tag=course.tag;
  const field=phase!=="pass"&&phase!=="end";
  hide("sport",!field);hide("results",phase!=="end");
  hide("pass",phase!=="pass");hide("under",phase==="pass");hide("duel",true);
  text("kind",view.kind==="local"?"둘이 대결":title(view));
  hide("start-over",phase==="end");hide("invite",phase==="end");
  hide("match",phase==="pass");hide("routes",phase==="pass");
  if(!field)return;
  courseHeader(view);
  set("weather",readout(leg));set("record",difference(leg));set("data",references(leg));
  hide("aim",!view.free);hide("flight",phase!=="flight");hide("receipt",!view.shown);
  hide("zoom",!view.free);hide("pad",!view.free);
  hide("pulse",true);
  if(view.free){
    for(const j of [0,1,2])text("duration-"+j,clock(leg.options[j].b.duration));
    action(view);
    text("spoken",titleOf(leg)+" · 25일 "+wind(leg.prev)+", 26일 "+wind(leg.now)+" · "+$("attempt").textContent);
  }
  if(phase==="flight")text("spoken","소포를 놓았어요.");
  if(view.shown)receipt(view);
}
export function playing(flags){
  const {running,follow,zoomed,moving,framed,sound}=flags;
  const toggle=(id,on,name,svg)=>{
    const el=$(id);
    pressed(el,on);label(el,name);
    if(svg)el.innerHTML=svg;
  };
  toggle("sound",sound,sound?"소리 끄기":"소리 켜기",icon(sound?"sound":"mute"));
  toggle("motion",moving,moving?"배경 움직임 멈추기":"배경 움직임 재생",icon(moving?"pause":"play"));
  toggle("follow",follow,follow?"눈밭 고정 시점으로 보기":"소포 따라가기",frame);
  toggle("zoom",zoomed,zoomed?"조준 화면 축소":"조준 화면 확대",zoomed?icon("minus"):zoom);
  toggle("screen",framed,framed?"기본 화면으로":"게임 화면 크게",framed?icon("shrink"):expand);
  const play=$("play");
  label(play,running?"다시 보기 일시정지":"낙하 다시 보기");
  play.innerHTML=icon(running?"pause":"play");
  set("pause",icon(running?"pause":"play")+(running?"멈춤":"계속"));
}
export function instruments(view,o,running){
  const {packet,total,at}=o;
  if(view.phase==="flight"){
    text("height",packet.h.toFixed(1)+" m");
    $("meter").firstElementChild.style.transform="scaleX("+(at/total)+")";
    const status=!running?"일시정지":packet.landed?"착지했어요":packet.out?"눈밭 밖으로 이동 중":view.drop.stamp&&packet.h<=8?"금빛 우표 획득":packet.open>.78?"바람을 타고 있어요":packet.open>.01?"낙하산을 펴는 중":"떨어지는 중";
    if($("flying").textContent!==status)text("flying",status);
  }else if(view.shown){
    const slider=$("frame");
    slider.value=String(Math.round(1000*at/total));
    slider.setAttribute("aria-valuetext",clock(at,total)+", 높이 "+packet.h.toFixed(1)+"미터");
    text("time",clock(at));
  }
}
