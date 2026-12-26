import {icon as standard} from "../flight/panel.js?v=7";
const drawings={
  shield:'<path d="M12 2c2 2 5 3 8 3v6q0 7-8 11-8-4-8-11V5q5 0 8-3Z"/><path d="m12 8 0 8m-3.5-6 7 4m-7 0 7-4"/>',
  undo:'<path d="M9 14 3.5 9 9 4m-5 5h10q6.5 0 6.5 5.5T14 20h-2"/>',
  bulb:'<path d="M9 17c0-3-4-4-4-8a7 7 0 1 1 14 0c0 4-4 5-4 8Zm1 4h4m-2-5v-6m-2 0h4"/>',
  meteo:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M10 4v16M3 15h18"/>',
  speed:'<path d="M12 4a9 9 0 0 0-7.8 13.4h15.6A9 9 0 0 0 12 4Zm0 9 4-5M6 9l.8.8M5 14h1m6-8v1"/><circle cx="12" cy="13" r="1.6"/>',
  route:'<circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M8 6h8a3 3 0 1 1 0 6H8a3 3 0 1 0 0 6h8"/>',
  bank:'<path d="M2 20h20M4 20V9l8-6 8 6v11M9 20v-7h6v7"/>'
};
export const icon=k=>drawings[k]?'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">'+drawings[k]+'</svg>':standard(k);
export const pad=n=>String(n).padStart(2,"0");
export const sign=n=>n>0?"+"+n:n===0?"0":"−"+Math.abs(n);
const meta=(id,k,label)=>'<button id="t-'+id+'" class="t-square" aria-label="'+label+'" title="'+label+'">'+icon(k)+'</button>';
const tool=(id,k,label)=>'<button id="t-'+id+'">'+icon(k)+label+'</button>';
export function rating(n){
  return '<span class="t-medal" role="img" aria-label="별 '+n+'개">'+[1,2,3].map(v=>'<i class="'+(n>=v?"won":"")+'">'+icon("star")+'</i>').join("")+'</span>';
}
const help=[
  '<h3>한 시간에 한 곳씩</h3>',
  '<p>지도에서 목적지를 골라 비행하세요. 한 번 움직일 때마다 딱 한 시간이 지나고, 모든 지점을 한 번씩 들르면 기지로 돌아올 수 있어요.</p>',
  '<p>지점 옆의 번개 숫자는 다음 구간에 쓸 에너지예요. 남은 에너지가 0 이상인 채로 돌아오면 성공이에요. 중간에 부족해도 끝까지 비교한 뒤 원하는 곳까지 되돌릴 수 있어요.</p>',
  '<h3>같은 곳인데 왜 숫자가 달라지나요?</h3>',
  '<p>도착하는 시각의 기온과 바람으로 계산해요. 지도에 표시된 항로는 게임용 경로예요. 실제 운항과 관련이 없어요.</p>',
  '<ul><li>거리는 두 지점의 직선거리 15km마다 1로 반올림하고 기본값 3을 더해요.</li><li>영하에서는 3°C마다 1을 올림해 더해요. 예를 들어 −4°C라면 2예요.</li><li>비행 방향으로 바람이 초속 1m만큼 불면 0.8을 빼고, 반대라면 더해요. 가까운 정수로 반올림하며 최소 총비용은 1이에요.</li></ul>',
  '<h3>작전이 진행되면</h3>',
  '<p>7번부터 방한막을 쓸 수 있어요. 한 구간의 추위와 맞바람 비용을 막아 줘요. 순풍의 혜택은 그대로예요. 13번부터 시각이 표시된 지점에는 그때만 갈 수 있어요.</p>',
  '<p>19번부터 방한막 충전소가 등장해요. 한 장을 보유할 수 있으니 남았다면 충전소로 들어갈 때까지 써 보세요. 사용하지 않았어도 충전 후에는 한 장이에요.</p>',
  '<h3>비행대 기체 모으기</h3>',
  '<p>같은 장의 작전 여섯 개를 모두 성공하면 새 기체가 생겨요. 25일과 26일 중 어느 날짜든 한 번 성공하면 그 번호가 채워져요. 다른 장을 먼저 해도 돼요.</p>',
  '<h3>두 날의 기록</h3>',
  '<p>별 세 개는 가능한 최소 비용, 두 개는 최소 비용과 한도의 중간 이하, 한 개는 한도 안에서 완주할 때 얻어요. 최저 비용과 에너지 한도는 날짜에 따라 달라져요. 결과에서는 같은 항로에서 실제로 쓴 게임 에너지를 비교해요. 작전 선택에서 25일로 바꿔 볼 수 있습니다.</p>',
  '<p>힌트와 되돌리기는 별을 줄이지 않아요. 3D 조종석의 별과 탐사 수첩은 따로 모아요. 지도에서 방향키로 지점을 바꾸고 비행 버튼에서 엔터를 누를 수 있어요.</p>'
].join("");
export function populate(host){
  host.innerHTML=[
    '<div class="t-heading">',
      '<button id="t-select" aria-haspopup="dialog" title="작전 선택">'+icon("list")+'<span id="t-num"></span> <b id="t-name"></b>'+icon("down")+'</button>',
      '<span id="t-badge"></span>',
      '<div class="t-head-buttons">'+meta("sound","mute","게임 소리")+meta("help","help","관제탑 이용 방법")+'</div>',
    '</div>',
    '<div class="t-board">',
      '<div class="t-plot">',
        '<div class="t-bar">',
          '<button id="t-date" aria-haspopup="dialog"><span id="t-day"></span><b id="t-clock"></b>'+icon("down")+'</button>',
          '<div class="t-signals"><span>교신</span><strong id="t-found"></strong></div>',
          '<div id="t-gauge"><span>'+icon("flash")+'<b id="t-left"></b><small id="t-limit"></small></span><div class="t-track"><i></i></div></div>',
        '</div>',
        '<span id="t-keys" class="sr">방향키로 다음 목적지를 선택하고 탭으로 이동하세요. 비행 버튼에서 엔터를 누르면 출발합니다.</span>',
        '<div id="t-map" role="group" aria-label="항로 지도에서 다음 목적지 선택" aria-describedby="t-keys">',
          '<canvas data-land aria-hidden="true"></canvas><canvas data-flight aria-hidden="true"></canvas>',
          '<div id="t-nodes"></div>',
        '</div>',
        '<div class="t-tools">',
          tool("undo","undo","한 수 취소"),tool("reset","reset","처음"),tool("table","meteo","관측표"),tool("hint","bulb","힌트"),
        '</div>',
      '</div>',
      '<section class="t-decision" aria-label="항로 계산과 비행">',
        '<div id="t-message"><span id="t-label"></span><span id="t-notice"></span><button id="t-correct" hidden></button></div>',
        '<div id="t-ticket">',
          '<div class="t-to">'+meta("prev","left","이전 목적지")+'<strong id="t-from"></strong>'+icon("fly")+'<strong id="t-to"></strong>'+meta("next","right","다음 목적지")+'</div>',
          '<div class="t-weather"><span id="t-arrive"></span><span id="t-temp"></span><span id="t-wind"></span></div>',
          '<div id="t-sum"></div>',
          '<div id="t-cost-line"></div>',
          '<button id="t-shield" aria-pressed="false">'+icon("shield")+'<span id="t-stock"></span><b id="t-save"></b></button>',
          '<button class="t-go" id="t-launch"></button>',
        '</div>',
        '<div id="t-end" hidden></div>',
      '</section>',
    '</div>',
    '<div id="t-journey"><div class="t-row"><h3>나의 항로</h3><button id="t-detail">'+icon("route")+' 항로 분석</button></div><div id="t-stops"></div></div>',
    '<div class="t-lower">',
      '<div id="t-story"></div><div id="t-progress"></div>',
    '</div>',
    '<div id="t-storage" role="status"></div><p id="t-live" class="sr" role="status" aria-atomic="true"></p>',
    '<dialog id="t-dialog" aria-labelledby="t-modal-name"><div class="dialog-head"><h2 id="t-modal-name"></h2><button id="t-dismiss" aria-label="창 닫기">'+icon("close")+'</button></div><div id="t-content"></div></dialog>'
  ].join("");
  return help;
}
