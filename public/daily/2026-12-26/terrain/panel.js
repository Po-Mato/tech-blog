import {time} from "../model.js";
import {routes,link,pickRoute} from "./routes.js";

export const icon=name=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-'+name+'"/></svg>';
export const get=key=>document.getElementById("g-"+key);
export const num=n=>String(n).padStart(2,"0");
export function write(id,value){
  if(get(id).textContent!==String(value))get(id).textContent=value;
}
export const toggle=(name,on)=>get(name).setAttribute("aria-pressed",on);
const button=(id,label,pic,visible="")=>'<button id="g-'+id+'" title="'+label+'" aria-label="'+label+'">'+(pic?icon(pic):"")+visible+'</button>';
const selector=(id,letter)=>'<button id="g-'+id+'" aria-haspopup="dialog" class="g-site"><span class="g-tag">'+letter+'</span><b></b>'+icon("down")+'</button>';
const group=(label,prefix,a,b)=>'<div class="g-switch" role="group" aria-label="'+label+'"><button id="g-'+prefix+'-0">'+a+'</button><button id="g-'+prefix+'-1">'+b+'</button></div>';
const station=(side,letter)=>'<div class="g-station"><div><span class="g-tag">'+letter+'</span><b id="g-name-'+side+'"></b></div>'+
  '<b id="g-air-'+side+'"></b><b id="g-feel-'+side+'"></b><span id="g-wind-'+side+'"></span></div>';
function menu(stations){
  const s=id=>stations.find(s=>s.id===id).name;
  return routes.map(({a,b,hour,title},i)=>'<a href="'+link(pickRoute(i))+'" data-crossing="'+i+'">'+
    '<small>'+num(i+1)+'</small><span><b>'+title+'</b><span>'+s(a)+' – '+s(b)+' · 26일 '+time(hour)+'</span></span>'+icon("right")+'</a>').join("");
}
export function panel(stations){
  get("app").innerHTML=[
    '<header class="g-head">',
      '<h2 id="g-title">'+icon("relief")+'입체 지형도</h2>',
      '<button id="g-plan" aria-haspopup="dialog">'+icon("list")+' 추천 구간</button>',
      button("card","카드 저장","save",'<span>카드 저장</span>'),
    '</header>',
    '<div class="g-grid">',
      '<section class="g-block g-stage" aria-label="입체 지형 탐색">',
        '<div class="g-pair">'+selector("left","A")+button("flip","두 지점 맞바꾸기","swap")+selector("right","B")+'</div>',
        '<div id="g-viewport">',
          '<div id="g-field" role="group" tabindex="0" aria-label="지형 회전" aria-describedby="g-drag g-near">',
            '<canvas id="g-volume" aria-hidden="true"></canvas><canvas id="g-ink" aria-hidden="true"></canvas>',
          '</div>',
          '<div id="g-message" role="status"><span>지형을 그리는 중</span><button id="g-again" hidden>다시 시도</button></div>',
          '<div id="g-zoom">'+button("in","지형 확대","plus")+button("out","지형 축소","minus")+'</div>',
          '<div id="g-cap"><span id="g-near"></span><span id="g-scale"></span></div>',
        '</div>',
        '<div class="g-camera" role="group" aria-label="지형 시점">',
          button("home","기본 시점","reset","기본")+button("top","위에서 보기",null,"위")+
          button("side","옆에서 보기",null,"옆")+button("lines","등고선 표시","layers","등고선")+
          button("spin","자동 회전","orbit","회전")+
          '<button id="g-section" aria-controls="g-cut" aria-expanded="false">단면'+icon("down")+'</button>',
        '</div>',
        '<span class="sr" id="g-drag">지형을 끌거나 방향키를 눌러 돌리세요. 더하기와 빼기 키로 확대하거나 축소하고 Home 키로 원래 시점으로 돌릴 수 있어요.</span>',
      '</section>',
      '<section id="g-cut" class="g-block g-trace" aria-label="두 지점 사이의 지형 단면">',
        '<div class="g-row"><h3>지형 단면</h3><button id="g-walk">'+icon("play")+' 단면 따라가기</button></div>',
        '<div class="g-profile"><canvas id="g-profile" aria-hidden="true"></canvas><input type="range" id="g-progress" aria-label="단면 위 위치" min="0" max="1000" step="1" value="500"></div>',
        '<div class="g-row g-depth"><span id="g-distance"></span><b id="g-metre"></b></div>',
        '<div id="g-jump"><button id="g-hill"></button><button id="g-sea"></button></div>',
      '</section>',
      '<section class="g-block g-condition" aria-label="시간별 관측 비교">',
        '<div class="g-row">'+group("날짜","date","25일","26일")+group("관측 항목","kind","기온","체감온도")+'</div>',
        '<div class="g-focus"><div><div id="g-clock"></div><h3 id="g-summary"></h3></div><div class="g-arrows">'+
          button("prev","한 시간 전","left")+button("auto","시간별 재생","play")+button("next","한 시간 후","right")+
        '</div></div>',
        '<div class="g-trend"><canvas id="g-trend" aria-hidden="true"></canvas><input id="g-hour" type="range" min="0" max="23" value="7" aria-label="관측 시각"></div>',
        '<button id="g-max"></button>',
        '<p id="g-gaps" hidden></p>',
        '<div class="g-conditions"><div class="g-columns"><span>관측 지점</span><span>기온</span><span>체감</span><span>바람</span></div>',
          station("a","A")+station("b","B"),
        '</div>',
        '<div class="g-go"><a id="g-map">'+icon("pin")+'<span></span></a><a id="g-compare">'+icon("split")+' 두 도시 비교</a></div>',
      '</section>',
      '<section class="g-block g-notes" aria-labelledby="g-story">',
        '<div class="g-row"><span id="g-index"></span><div class="g-arrows">'+button("prior","이전 추천 구간","left")+button("more","다음 추천 구간","right")+'</div></div>',
        '<h3 id="g-story"></h3><p id="g-copy"></p>',
        '<div class="g-go"><a id="g-return">'+icon("target")+'<span></span></a><a id="g-fly">'+icon("fly")+'<span></span></a></div>',
        '<a id="g-photo">'+icon("camera")+' 이 구간에서 항공 촬영 '+icon("right")+'</a>',
      '</section>',
    '</div>',
    '<div class="g-caption">양끝은 기상청 지상 관측값입니다. 선은 두 지점을 잇는 지형 단면이에요. <a id="g-source" target="_blank" rel="noreferrer">관측 원문 '+icon("arrow")+'</a></div>',
    '<div class="sr" id="g-status" role="status" aria-atomic="true"></div>',
    '<dialog id="g-routes" aria-labelledby="g-routes-title"><div class="dialog-head"><h2 id="g-routes-title">추천 구간</h2>'+button("close","닫기","close")+'</div><div id="g-list">'+menu(stations)+'</div></dialog>'
  ].join("");
}
