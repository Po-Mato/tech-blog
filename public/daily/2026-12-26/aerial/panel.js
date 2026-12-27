import {filters} from "./exposure.js";
import {two} from "./journey.js";

export const get=id=>document.getElementById("x-"+id);
export const icon=key=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-'+key+'"/></svg>';
export function write(key,s){
  if(get(key).textContent!==String(s))get(key).textContent=s;
}
export const toggle=(key,on)=>get(key).setAttribute("aria-pressed",on);
export const press=(id,picture,title,content="")=>'<button type="button" id="x-'+id+'" aria-label="'+title+'" title="'+title+'">'+(picture?icon(picture):"")+content+'</button>';
const dates=id=>'<div class="x-date" role="group" aria-label="관측 날짜"><button id="x-'+id+'-25">25일</button><button id="x-'+id+'-26">26일</button></div>';
const badgeColors=["미촬영","동","은","금"];
export const gradeName=n=>badgeColors[n];
export function ribbons(n,score){
  const s=n?gradeName(n)+" "+score+"점":"미촬영";
  return '<span class="x-award" data-award="'+n+'">'+(n?icon("aperture"):"")+s+'</span>';
}
export function factPanel(){
  return [
    '<div class="x-caption"><span id="x-when"></span>'+dates("day")+'</div>',
    '<div class="x-fact">',
      '<div><h3 id="x-place"></h3><span id="x-type"></span></div>',
      '<div id="x-reading"></div>',
    '</div>',
    '<div id="x-numbers"></div>',
    '<p id="x-blurb"></p>',
    '<div class="x-take-row"><button id="x-start">'+icon("camera")+'<span>촬영 시작</span></button><button id="x-best">최고 사진</button></div>',
    '<div class="x-extra"><button id="x-weather" class="x-tool">'+icon("split")+' 두 날 비교</button><button id="x-strip" class="x-tool" hidden>'+icon("film")+' 세 장 보기</button></div>'
  ].join("");
}
function lineup(){
  return [0,1,2].map(i=>
    '<button id="x-chapter-'+i+'" class="x-chapter"><span class="x-idx">'+two(i+1)+'</span><b></b><span class="x-mark"></span></button>'
  ).join("");
}
function landing(){
  return [
    '<div class="x-table" id="x-lobby">',
      '<div class="x-scenery">',
        '<div id="x-berth">',
          '<div id="x-window">',
            '<canvas id="x-world" aria-hidden="true"></canvas>',
            '<div id="x-shade" aria-hidden="true"></div>',
            '<div id="x-stamp"><span id="x-num"></span><span id="x-flag">비행 게임</span></div>',
            '<button id="x-quick" aria-label="바로 촬영 시작">'+icon("camera")+' 촬영</button>',
            '<div id="x-heading"><h3 id="x-name"></h3><p id="x-route"></p></div>',
            '<div id="x-paging">'+press("prev","left","이전 구간")+press("next","right","다음 구간")+'</div>',
            '<div id="x-screen" tabindex="0" role="group" aria-label="촬영 구도" aria-describedby="x-use" hidden>',
              '<div id="x-reticle" aria-hidden="true"><i></i><i></i><i></i><i></i><div id="x-ring"></div><b></b></div>',
              '<div id="x-flash"></div>',
            '</div>',
            '<div id="x-load" role="status"><div class="x-wheel">'+icon("aperture")+'</div><span>비행 준비 중</span><strong id="x-loading-text"></strong><button id="x-retry" hidden>다시 시도</button></div>',
          '</div>',
        '</div>',
        '<div class="x-roll" role="group" aria-label="촬영 장면">'+lineup()+'</div>',
      '</div>',
      '<section class="x-info" aria-labelledby="x-place">'+factPanel()+'</section>',
      '<div id="x-notes"><span id="x-saved"></span><span id="x-craft"></span></div>',
      '<div class="x-shortcuts"><a id="x-terrain">'+icon("relief")+'입체 지형</a><a id="x-hangar">'+icon("fly")+'격납고</a></div>',
    '</div>'
  ].join("");
}
function camera(){
  const levels=["중심","배율","순간"].map((s,i)=>'<span id="x-gauge-'+i+'"><i></i>'+s+'</span>').join("");
  return [
    '<dialog id="x-camera" aria-labelledby="x-action">',
      '<div class="x-kit">',
        '<div class="x-heads">',
          press("leave","close","촬영 닫기"),
          '<div><h3 id="x-action"></h3><span id="x-scene"></span></div>',
          '<div class="x-moment"><span id="x-measure"></span><b id="x-indicator"></b></div>',
          press("sound","wave","촬영 효과음"),
        '</div>',
        '<div id="x-sensor"></div>',
        '<div class="x-console">',
          '<div class="x-advice"><strong id="x-hint" role="status"></strong><div class="x-gauges">'+levels+'</div></div>',
          '<div class="x-sync">',
            press("rolling","pause","일시 정지"),
            '<div class="x-linear"><input type="range" id="x-time" min="-1000" max="1000" value="-1000" step="1" aria-label="촬영 순간"></div>',
            press("cue","reset","처음부터 재생"),
          '</div>',
          '<div class="x-row">',
            '<div class="x-glass">',
              '<label for="x-zoom"><span class="sr">촬영 배율 </span>'+icon("search")+' <span id="x-mag"></span></label>',
              '<input type="range" id="x-zoom" min="100" max="200" step="1" value="120">',
            '</div>',
            '<button id="x-fire" aria-label="촬영" title="촬영"><i>'+icon("camera")+'</i></button>',
            '<button id="x-center">'+icon("target")+'초점 맞춤</button>',
          '</div>',
          '<div id="x-use">기체를 눌러 구도를 잡고 시간 막대가 가운데에 올 때 찍으세요.</div>',
        '</div>',
      '</div>',
    '</dialog>'
  ].join("");
}
function darkroom(){
  return [
    '<section id="x-review" class="x-table" aria-labelledby="x-subject" hidden>',
      '<div class="x-captured">',
        '<div class="x-paper"><canvas id="x-image" aria-label="촬영한 항공 게임 장면"></canvas>',
          '<div><b id="x-subject"></b><span id="x-byline"></span></div></div>',
        '<div class="x-filters" role="group" aria-label="사진 색감">',
          ...filters.map((f,i)=>'<button id="x-filter-'+i+'">'+f+'</button>'),
        '</div>',
      '</div>',
      '<div id="x-eval" class="x-info">',
        '<div class="x-headline"><b id="x-result"></b><span id="x-grade"></span></div>',
        '<div id="x-scores"></div>',
        '<p id="x-detail"></p>',
        '<div id="x-keep"></div>',
        '<div class="x-edits"><button id="x-redo">'+icon("reset")+'다시 찍기</button><button id="x-advance"><span>다음 촬영</span>'+icon("right")+'</button></div>',
        '<div class="x-extra"><button id="x-download" class="x-tool">'+icon("save")+' 사진 저장</button><button id="x-both" class="x-tool">'+icon("split")+' 두 날 비교</button></div>',
        '<button id="x-printall" class="x-tool" hidden>'+icon("film")+' 세 장 모아 보기</button>',
        '<button id="x-return">'+icon("left")+' 구간으로 돌아가기</button>',
      '</div>',
    '</section>'
  ].join("");
}
function dialog(id,title,body){
  return '<dialog class="x-dialog" id="x-'+id+'" aria-labelledby="x-'+id+'-name"><div class="x-cap"><h3 id="x-'+id+'-name">'+title+'</h3>'+press("close-"+id,"close","닫기")+'</div>'+body+'</dialog>';
}
export function panel(){
  get("app").innerHTML=[
    '<div class="x-header"><h2 id="x-title">'+icon("camera")+' 하늘 사진관</h2>',
      '<button id="x-select" aria-haspopup="dialog">'+icon("list")+' 구간<span> 선택</span></button>',
      '<button id="x-album" aria-haspopup="dialog">'+icon("film")+'앨범 <span id="x-total"></span></button>',
    '</div>',
    landing(),darkroom(),
    '<div class="x-note">기상청 지상 관측 · 지형을 바탕으로 그린 게임 화면</div>',
    '<div id="x-warn" hidden>기록을 이 탭에서만 보관합니다. 간직하고 싶은 사진은 따로 저장해 주세요.</div>',
    '<p class="sr" id="x-status" role="status" aria-atomic="true"></p>',
    camera(),
    dialog("places","촬영 구간",'<div id="x-choices"></div>'),
    dialog("gallery","나의 앨범",'<div class="x-totals"><span id="x-balance"></span>'+dates("gallery")+'</div><div id="x-print-bar"><button id="x-poster" class="x-tool" hidden>'+icon("film")+' 추천 사진 모아 보기</button><span id="x-proof-text" role="status"></span></div><div id="x-collection"></div>'),
    dialog("twin","두 날 비교",'<div id="x-twin-body"></div>'),
    dialog("contact","비행 사진 모음",'<div id="x-negative" role="status"></div><button id="x-reel-save">'+icon("save")+' 한 장으로 저장</button>')
  ].join("");
}
