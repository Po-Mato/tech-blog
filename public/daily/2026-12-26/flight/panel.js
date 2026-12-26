const paths={
  sound:'<path d="M3 9h4l5-4v14l-5-4H3zM15 8a5.6 5.6 0 0 1 0 8m3-11a9.4 9.4 0 0 1 0 14"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5.1 2.1Q12 12.3 12 14m0 3v.1"/>',
  star:'<path d="m12 2 3.08 6.52 7.12 1.04-5.15 4.88 1.25 7.07-6.3-3.44-6.3 3.44 1.25-7.07L1.8 9.56l7.12-1.04Z" fill="currentColor" stroke-width="1"/>',
  plane:'<path d="m2 15 8-6V4a2 2 0 0 1 4 0v5l8 6v2l-8-3v4l2 2v2l-4-1-4 1v-2l2-2v-4l-8 3Z" fill="currentColor"/>',
  flash:'<path d="M14 2 4 14h7l-1 8 10-13h-7Z" fill="currentColor"/>',
  album:'<path d="M6 3h14v18H6a2 2 0 0 1-2-2V5q0-2 2-2Zm2 0v18M2 7h4M2 12h4M2 17h4m6-11h5m-5 4h3"/>',
  list:'<path d="M3 4h7v7H3zm11 0h7v7h-7zM3 15h7v6H3zm11 0h7v6h-7z"/>',
  ring:'<circle cx="12" cy="12" r="8.5" stroke-width="3.1"/><circle cx="12" cy="12" r="2" fill="currentColor"/>',
  heat:'<path d="M13 2c1 7-7 6-5 12-2-1-2-2-2-3C0 23 19 27 19 15a9 9 0 0 0-3-6q0 3-2 4c1-4 2-7-1-11Z" fill="currentColor"/>',
  avoid:'<path d="m7 7 10 10M7 17 17 7" stroke-width="3"/><circle cx="12" cy="12" r="10"/>',
  check:'<path d="M4 13l5 5L20 6" stroke-width="3"/>',
  hanger:'<path d="M10 5a2 2 0 1 1 3.5 1.4L12 8v2L2 17v2h20v-2l-10-7"/>',
  move:'<path d="M12 2v20M2 12h20M9 5l3-3 3 3m-6 14 3 3 3-3m4-10 3 3-3 3M5 9l-3 3 3 3"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>'
};
export function icon(key){
  const data=paths[key]||'<use href="#i-'+key+'"/>';
  return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">'+data+'</svg>';
}
const meta=(id,label,code)=>'<button class="f-square" id="f-'+id+'" title="'+label+'" aria-label="'+label+'">'+icon(code)+'</button>';
const detail=(code,name,desc)=>'<div class="f-lesson">'+icon(code)+'<div><b>'+name+'</b><p>'+desc+'</p></div></div>';
function modal(id,title,body){
  return '<dialog id="f-'+id+'" class="f-dialog" aria-labelledby="f-'+id+'-title">'+
    '<div class="dialog-head"><h2 id="f-'+id+'-title">'+title+'</h2><button data-dismiss aria-label="닫기">'+icon("close")+'</button></div>'+
    '<div class="f-dialog-content">'+body+'</div></dialog>';
}
const lesson=[
  detail("move","화면을 누르고 끌기","화면 어디서든 끌거나 원하는 위치를 톡 누르세요. PC에서는 마우스를 움직이거나 방향키, W A S D로 조종해요."),
  detail("ring","관측 고리","기체 가운데로 고리를 통과하세요. 점선 끝의 작은 조준점은 다음 고리를 통과할 위치예요. 중심에 가까울수록 점수가 높아요."),
  detail("heat","주황 고리","기체의 열을 더 많이 회복해요. 추울수록 열이 빨리 줄어들고, 열이 0이 되면 비행이 끝납니다."),
  detail("avoid","붉은 소용돌이","부딪히면 기체의 열이 줄고 연속 통과 기록이 끊겨요."),
  detail("flash","집중 비행","번개가 차면 버튼이나 스페이스바를 누르세요. 약 3초 동안 시간이 느려지고, 소용돌이를 한 번 막아요. 고리를 지나면 다시 충전돼요.")
].join("");
export function buildPanel(root){
  root.innerHTML=[
    '<div id="f-stage" class="f-stage" data-screen="lobby" tabindex="-1">',
    '<div id="f-skies" aria-hidden="true"><canvas id="f-world"></canvas><canvas id="f-air"></canvas></div>',
    '<div id="f-home" class="f-home">',
      '<div class="f-access">',
        '<button id="f-journal" aria-haspopup="dialog">'+icon("album")+' 관측 일지 <span id="f-total">0 / 12</span></button>',
        meta("audio","소리 켜기","mute"),meta("guide","비행 안내","help"),
      '</div>',
      '<div class="f-title"><p><i></i> 2026.12.26 <span></span> 관측 임무</p>',
        '<h2>한파 <em>비행대</em></h2>',
        '<p>그날의 바람을 타고 전국 12개 항로를 누비세요.</p>',
      '</div>',
      '<button id="f-hangar" aria-label="관측기 도색 선택" title="관측기 도색 선택" aria-haspopup="dialog">'+icon("hanger")+'<span id="f-paint">기체 변경</span>'+icon("right")+'</button>',
      '<div class="f-console">',
        '<div class="f-kind" aria-label="비행 모드" role="group"><button id="f-story" aria-pressed="true">임무 비행</button><button id="f-free" aria-pressed="false">자유 비행</button></div>',
        '<div id="f-episode">',
          meta("prev","이전 임무","left"),
          '<button id="f-chooser" aria-label="전체 임무에서 선택" aria-haspopup="dialog"><small id="f-m-id"></small><b id="f-m-name"></b>'+icon("down")+'</button>',
          meta("next","다음 임무","right"),
        '</div>',
        '<div id="f-custom" hidden>',
          '<button id="f-place" aria-label="지점 선택" aria-haspopup="dialog">'+icon("pin")+'<span id="f-station"></span>'+icon("down")+'</button>',
          '<label><select id="f-day" aria-label="비행 날짜"><option value="prev">25일</option><option value="now">26일</option></select>'+icon("down")+'</label>',
          '<label><select id="f-hour" aria-label="비행 시각"></select>'+icon("down")+'</label>',
        '</div>',
        '<div id="f-readings"><span id="f-origin"></span><span id="f-temp"></span><span id="f-wind"></span></div>',
        '<div class="f-actions" id="f-actions"><button id="f-start" class="f-go" disabled>'+icon("plane")+'<span>출발 준비 중</span></button><button id="f-practice" class="f-soft" disabled>연습 비행</button></div>',
        '<div id="f-nodata" hidden>바람 기록이 비어 있어요.<button id="f-near"></button></div>',
        '<p id="f-status" role="status"></p>',
      '</div>',
    '</div>',
    '<div id="f-instruments" hidden>',
      '<div class="f-flight-top">',
        '<div class="f-meter"><span class="f-count">'+icon("ring")+'<b id="f-count"></b><small id="f-goal"></small></span>',
        '<span class="f-power">'+icon("heat")+'<span class="f-tank"><i id="f-energy"></i></span><b id="f-left"></b></span></div>',
        '<div class="f-tally"><strong id="f-score"></strong><span id="f-chain"></span></div>',
        '<div class="f-toolbar">'+meta("in-audio","소리 켜기","mute")+meta("pause","비행 일시 정지","pause")+'</div>',
      '</div>',
      '<div class="f-flight-bottom">',
        '<div class="f-gauge" id="f-gauge"><b id="f-at"></b><p>'+icon("wind")+'<span id="f-flow"></span></p></div>',
        '<div class="f-distance"><span id="f-distance-title"></span><div class="f-progress"><i id="f-completion"></i>'+icon("plane")+'</div></div>',
        '<button id="f-boost" aria-label="집중 비행" title="집중 비행 · 스페이스바">'+icon("flash")+'<span>집중</span></button>',
      '</div>',
      '<div class="f-notice" id="f-notice" hidden></div>',
    '</div>',
    '<div id="f-counting" hidden><strong id="f-tick"></strong><p id="f-how"></p><button id="f-skip">바로 비행 '+icon("right")+'</button></div>',
    '<div class="f-overlay" id="f-break" role="dialog" aria-labelledby="f-break-title" aria-modal="true" hidden>',
      '<div class="f-modal">',
        '<h3 id="f-break-title">잠시 멈춤</h3><p id="f-aim"></p>',
        '<p class="f-key-tip">화면 드래그 또는 방향키로 조종 · 스페이스바로 집중</p>',
        '<div class="f-options"><button id="f-in-guide">비행 안내</button><button id="f-ghost">최고 기록 표시</button></div>',
        '<div class="f-actions"><button id="f-resume" class="f-go">'+icon("play")+'계속 비행</button><button id="f-again" class="f-soft">'+icon("reset")+'재시작</button></div>',
        '<button id="f-leave" class="f-exit">'+icon("back")+' 임무 선택으로</button>',
      '</div>',
    '</div>',
    '<div class="f-overlay" id="f-end" role="dialog" aria-labelledby="f-end-title" aria-modal="true" hidden>',
      '<div class="f-modal f-receipt">',
        '<p id="f-end-place"></p>',
        '<h3 id="f-end-title" tabindex="-1"></h3>',
        '<div id="f-stars" class="f-stars"></div>',
        '<div class="f-total-line"><strong id="f-end-score"></strong><span id="f-record-label"></span></div>',
        '<ul id="f-objectives"></ul>',
        '<p id="f-achieve"></p><p id="f-brief-end"></p>',
        '<div class="f-actions"><button id="f-continue" class="f-go"></button><button id="f-retry" class="f-soft">'+icon("reset")+'다시 비행</button></div>',
        '<div class="f-options"><button id="f-homeward">임무 선택</button><button id="f-view-map">지도 보기</button><button id="f-export">'+icon("save")+'기록 저장</button></div>',
        '<p id="f-file-note" role="status"></p>',
      '</div>',
    '</div>',
    '</div>',
    '<div id="f-desk">',
      '<section class="f-field"><h3 id="f-section-title"></h3><p id="f-report"></p>',
        '<div class="f-metrics"><span id="f-impact"></span><button id="f-atlas">지도에서 보기 '+icon("right")+'</button></div>',
      '</section>',
      '<section class="f-assignment"><h3 id="f-mission-heading">이번 비행의 목표</h3><p id="f-instructions"></p>',
        '<ul id="f-tasks"></ul><p id="f-personal"></p>',
      '</section>',
    '</div>',
    '<p id="f-storage" hidden>이 브라우저에서는 개인 기록을 저장할 수 없어요. 지금 열린 탭에서만 기록을 유지합니다.</p>',
    modal("help","비행 안내",lesson+'<p class="f-inline-tip">비행 중 P 또는 Esc로 멈출 수 있어요. 연습 비행은 속도가 느리고 열이 떨어져도 계속 날 수 있어요. 연습 결과는 저장하지 않아요.</p><button class="f-go" data-dismiss>알겠어요</button>'),
    modal("book","관측 일지",'<div id="f-stat"></div><div id="f-courses"></div><div id="f-history"></div><p class="f-inline-tip">모든 임무를 자유롭게 고를 수 있습니다. 별은 각 임무에서 한 번에 얻은 최고 개수입니다. 최고 점수와 경로는 별도로 보관합니다.</p>'),
    modal("paints","관측기 도색",'<div id="f-liveries"></div><p class="f-inline-tip">임무를 완수하면 새 도색이 열립니다. 색에 따른 비행 성능 차이는 없습니다.</p>'),
  ].join("");
}
export function stars(n){
  return [0,1,2].map(i=>'<span class="'+(i<n?"lit":"dim")+'">'+icon("star")+'</span>').join("");
}
