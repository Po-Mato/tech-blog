import {time,display,observation,windName,fragment} from "../model.js";
import {order,clock,fullNames,loadFor,actual} from "./weather.js";
import {word,awards} from "./circuit.js";
import {other} from "./review.js";
import {icon} from "./panel.js";
import {temp,badge,building} from "./board.js";
import {interval} from "./routes.js";

const arrow=icon("right");
const source=r=>'<a href="'+observation(r.day,r.hour)+'" target="_blank" rel="noreferrer">기상청 관측표 '+icon("arrow")+'</a>';
const jump=(stage,r)=>'<a href="'+fragment({id:stage.id,...r,metric:1})+'">지도에서 보기 '+arrow+'</a>';
const history=()=>'<button data-ht-act="book">이야기 목록 '+arrow+'</button>';
const title=(name,h)=>'<h4>'+icon(name)+h+'</h4>';
const rules=[
  "기온 0°C 미만, −9°C 이하, −15°C 이하",
  "기온 2°C 이하, −6°C 이하, 풍속 6m/s 이상",
  "체감 −5°C 이하, −13°C 이하, 풍속 10m/s 이상"
];
function conditions(row){
  const base=loadFor(row);
  return `<dl class="ht-conditions">
    ${order.map(i=>`<div><dt>${building(i)}</dt><dd>${rules[i]}</dd><dd>${base[i]}${row.request===i?" + 1":""}</dd></div>`).join("")}
    </dl>`;
}
function description(row){
  return `<p>한 곳당 기본 1에 해당하는 조건마다 1씩 더해요. 마지막 숫자가 이번 시간의 필요량이에요.</p>
    ${conditions(row)}
    <p>풍속이 초속 2m, 4m, 7m 이상일 때마다 풍력 발전량이 1씩 늘어요. 이 시간의 풍속은 ${display(row.wind," m/s")}, 풍력 발전량은 ${row.windPower}입니다.</p>`;
}
export function details(stage,row,turn){
  const alt=actual(stage.station,other(row.k));
  const at=row.request,sign=row.off;
  return `<article class="ht-observation">
    <h4>${stage.station.name} · ${clock(row.k)} <small>기상청</small></h4>
    <div class="ht-triplet">
      <div><span>기온</span><b>${temp(row.air)}</b></div><div><span>체감온도</span><b>${temp(row.feel)}</b></div>
      <div><span>${windName(row.dir)}</span><b>${display(row.wind," m/s")}</b></div>
    </div>
    <p>${alt?clock(alt.k)+" · 기온 "+temp(alt.air)+" · 체감 "+temp(alt.feel)+" · "+display(alt.wind," m/s"):"다른 날 같은 시각은 자료가 부족해요."}</p>
    <div class="ht-inline">${source(row)}${jump(stage,row)}</div>
    ${title("bolt","이 시간의 게임 규칙")}
    <div class="ht-sums"><b>필요 ${row.total}</b><b>공급 ${row.source} + ${row.windPower} = ${row.power}</b></div>
    <p>먼저 고른 건물에 ${row.lead}, 다음 건물에 ${row.tail}만큼 보냅니다.</p>
    ${at>=0?'<p class="ht-amber">'+fullNames[at]+" · "+row.notice+" 부탁으로 1을 더 써요. 6 이상 남기면 3점을 더 얻어요.</p>":""}
    ${sign>=0?'<p class="ht-amber">'+fullNames[sign]+" 배관 점검 중 · 첫째로 보낼 수 없어요.</p>":""}
    ${turn?'<div class="ht-callout">내 배분 · '+word(turn.id)+'<br>남은 열 '+turn.next.grid.join(" · ")+(turn.failed?" · 난방 중단":" · 불빛 +"+turn.points)+'</div>':""}
    ${description(row)}
    <p class="ht-foot">조건과 배분량은 게임 설정입니다. 마을과 강설 효과도 가상 연출입니다.</p>
  </article>`;
}
export function timeline(stage,stat,at=stat.mark){
  const item=r=>{
    const i=r.index,spent=stat.run.steps[i],event=badge(r);
    const action=spent?word(spent.id):"";
    const code=spent?(spent.failed?"stop":"done"):"next";
    const txt=spent?spent.failed?"꺼짐":"+"+spent.points:i===stat.mark?"지금":"";
    const change=stage.rows[i-1]?.day!==r.day;
    return (change?'<h4>'+clock(r.k).split(" ")[0]+'</h4>':"")+`
    <button class="ht-hour" data-ht-detail="${i}" data-played="${code}" id="ht-hour-${i}" ${i===at?'aria-current="true"':""}>
      <span>${time(r.hour)}</span><b>${r.power}</b>
      ${r.demand.map((n,j)=>'<span class="'+(r.request===j?'mail':r.off===j?'closed':'')+'">'+n+"</span>").join("")}
      <b class="ht-tally">${txt}</b>${arrow}
      ${event||action?'<div>'+event+'<span>'+action+'</span></div>':""}
    </button>`;
  };
  return `<div class="ht-scroll">
    <p>${stage.station.name} · ${interval(stage)}<br>마을·온실·역은 필요한 열이에요. 시간을 누르면 실제 관측값과 배분 내역을 볼 수 있어요.</p>
    <div class="ht-hour-header"><span>시각</span><b>공급</b><span>마을</span><span>온실</span><span>역</span><span>불빛</span></div>
    ${stage.rows.map(item).join("")}
  </div>`;
}
export function scoreGuide(stage,stat){
  const {win,score}=stat;
  const [,two,three,max]=awards(stage.max);
  return `<div class="ht-scroll">
    <div class="ht-bookmark"><div>이번 판 <b>${score}</b></div><div>내 최고 <b>${win?.score??"—"}</b></div><div>최고 가능 <b>${max}</b></div></div>
    ${title("bulb","남긴 열이 불빛 점수가 돼요")}
    <p>한 시간 뒤 건물별로 열이 3 이상이면 1점, 6 이상이면 2점을 받아요. 세 곳에서 매시간 최대 6점, 주민 부탁을 들어주면 3점을 더 받아요.</p>
    <div class="ht-targets">${["한 번 완주",two+"점 이상",three+"점 이상"].map((word,i)=>'<div><b>'+icon("star")+' × '+(i+1)+'</b><span>'+word+'</span></div>').join("")}</div>
    <p>세 곳 모두 마지막까지 불이 켜져 있어야 별을 받아요. 별 두 개는 최고 가능 점수의 76%, 세 개는 94%부터예요. 소수점은 올려요.</p>
    <p>${icon("crown")} 최고 가능 점수는 이 날씨와 발전기로 모든 선택을 계산해서 구해요. 다시 도전해 같은 점수를 얻으면 버린 열이 적은 순서를 남겨요.</p>
    <p class="ht-foot">힌트와 되돌리기에 감점은 없어요. 공유받은 배분을 감상해도 내 기록은 바뀌지 않아요.</p>
    <div class="ht-inline">${history()}<button data-ht-act="help">방법 보기 ${arrow}</button></div>
  </div>`;
}
export function help(stage,stat){
  const {row}=stat,active=stage.rules;
  const explain=(name,txt,on)=>'<li><strong>'+name+(on?"":" · 이후 등장")+'</strong><p>'+txt+'</p></li>';
  const modes=stage.base%2?Math.ceil(stage.base/2)+" → "+Math.floor(stage.base/2)+" 순으로 반복해요.":stage.base/2+"씩 발전해요.";
  return `<div class="ht-scroll">
    <p class="ht-callout">한 시간씩 열을 보내 세 곳 모두 마지막까지 1 이상 남기세요. 천천히 생각해도 돼요.</p>
    <ol class="ht-how">
      <li><strong>가장 먼저 데울 건물을 고르세요.</strong>
        <p>이번 시간 공급 ${row.power} 중 60%를 올림해 ${row.lead}만큼 보내고, 다음 건물에 ${row.tail}만큼 보냅니다. 순서는 마을 → 온실 → 역 → 마을이에요.</p></li>
      <li><strong>배분판으로 남을 열을 확인하세요.</strong>
        <p>지금 가진 열 + 받은 열 − 필요한 열이에요. 각 건물은 9까지 담아요. 남기지 못한 곳이 있으면 한 시간 전으로 돌아갈 수 있어요.</p></li>
      <li><strong>열 보내기를 눌러 시간을 넘기세요.</strong>
        <p>열을 3 이상 남긴 곳은 불빛 1점, 6 이상이면 2점이에요. 앞으로 필요한 열은 시간표에서 미리 볼 수 있어요.</p></li>
    </ol>
    <div class="ht-inline"><button data-ht-act="score">별 기준 ${arrow}</button><button data-ht-act="agenda">시간표 ${arrow}</button></div>
    ${title("clock","일하다 보면 생기는 일")}
    <ul class="ht-rules">
      ${explain("5장부터 주민 부탁","세 시간마다 한 곳에서 열을 1 더 써요. 해당 장소에 6 이상 남기면 3점을 추가로 받아요.",active.requests)}
      ${explain("7장부터 둘째 바꾸기","첫째를 고르고 나서 둘째와 마지막을 맞바꿔요.",active.reverse)}
      ${explain("9장부터 축전지","처음엔 2가 있어요. 2를 쓰면 마지막 건물도 2를 받아요. 건물에서 넘친 열은 축전지에 4까지 저장하고 나머지는 버려요.",active.bank)}
      ${explain("13장부터 배관 점검","점검 중인 곳에는 첫째로 보낼 수 없어요. 둘째로 보내거나 축전지를 쓰세요.",active.work)}
    </ul>
    ${title("wind","날씨가 바꾸는 것")}
    <p>${clock(row.k)} 기준이에요. 이 발전기는 기본으로 ${modes} 풍력 전기는 그 위에 더해져요.</p>
    ${description(row)}
    <p>시간표에서 택한 시각의 기상청 관측표도 열 수 있어요. 가상의 열 단위와 설비는 게임에만 쓰입니다.</p>
    <p class="ht-foot">키보드로 배분판에 초점을 둔 뒤 1·2·3으로 선택하고 Enter로 보내세요. 마을 움직임은 왼쪽 위에서 멈출 수 있어요.</p>
    <div class="ht-inline">${history()}<button data-ht-act="free">자유 교대 ${arrow}</button></div>
  </div>`;
}
