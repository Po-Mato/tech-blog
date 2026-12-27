
import {CANONICAL,time,observation} from "../model.js";
import {order,clock,dayNumber,loadFor,names,sum,turbines} from "./weather.js";
import {stars,word,awards} from "./circuit.js";
import {shortage,compare,overlap} from "./review.js";
import {sharePlan} from "./routes.js";
import {icon,starLine,$,set,text} from "./panel.js";
import {temp,signed,building,adviceBlock,badge} from "./board.js";

const action=(key,title,image,cls="")=>'<button data-ht-act="'+key+'" class="'+cls+'">'+
  (image?icon(image):"")+title+'</button>';
const direct=(key,title,cls="")=>'<button data-ht-go="'+key+'" class="'+cls+'">'+title+icon("right")+'</button>';
const restart=()=>action("replay","다시 도전","reset");
const digits=(tag,units)=>'<b>'+tag+'</b><span>'+units+'</span>';
export function next(stage,all){
  if(!stage.number)return action("free","다른 교대 고르기","globe","ht-primary");
  if(stage.number<16)return direct(stage.number+1+(stage.paired?"/25":""),(stage.number+1)+"장으로","ht-primary");
  if(all.both===16)return action("book","완성한 이야기 보기","award","ht-primary");
  return direct(all.next.tag,"다음 이야기","ht-primary");
}
export function result(stage,stat,all){
  const {viewer,run,row,move,win,improved,advice}=stat;
  if(viewer)return;
  const back=action("undo","한 시간 되돌리기","undo","ht-primary");
  if(run.fail){
    const causes=order.filter(i=>move.loss[i]>0).map(i=>{
      return '<li>'+building(i)+' · '+move.state.grid[i]+' + '+row.options[move.id].heat[i]+" − "+row.demand[i]+
        ' = '+move.raw[i]+"</li>";
    }).join("");
    set("result",`<div class="ht-kicker">${clock(row.k)} · 열 부족</div>
      <h3>불이 꺼졌어요</h3><p>${shortage(move)}만큼 더 필요해요. 세 곳 모두 열이 1 이상 남아야 해요.</p>
      <ul class="ht-causes">${causes}</ul>
      <div class="ht-retry">${back}
        <div class="ht-inline">${action("tip","힌트","bulb")}${action("agenda","시간표","list")}${restart()}</div>
      </div>
      ${advice?'<div class="ht-guidance">'+adviceBlock(advice)+'</div>':""}`);
    return;
  }
  if(!run.done)return;
  const grade=stars(run.score,stage.max);
  const crown=run.score===stage.max;
  const line=crown?"최고점 달성":improved?"내 최고 기록":grade===3?"별 세 개":"교대 완료";
  const mail=stage.countMail?'<div>'+digits(run.requests+" / "+stage.countMail,"부탁 성공")+'</div>':"";
  const goal=grade<3?"별 "+(grade+1)+"개까지 "+(awards(stage.max)[grade]-run.score)+"점":crown?"이 설비로 얻을 수 있는 최고점":"최고점까지 "+(stage.max-run.score)+"점";
  const ending=all.both===16?"두 날을 모두 밝혔어요":all.count===16&&!stage.paired&&stage.number===16?"16개 마을을 밝혔어요":"세 곳 모두 따뜻해요";
  set("result",`<div class="ht-result-line">
    <div class="ht-kicker">${icon(crown?"crown":"award")}${line}</div>${starLine(grade)}</div>
    <h3>${ending}</h3>
    <p>${stage.answer??stage.station.name+"에서 "+stage.count+"시간 동안 세 곳의 불을 지켰어요."}</p>
    <div class="ht-outcome">
      <div>${digits(run.score+" / "+stage.max,"불빛")}</div>${mail}
      <div>${digits(run.waste,"버린 열")}</div>
      <div>${digits(win.score,"내 최고")}</div>
    </div>
    <div class="ht-marks"><button class="ht-record-note" data-ht-act="score">${goal} ${icon("info")}</button>
      ${stage.number?action("letter","마을 편지","letter","ht-received-btn"):""}</div>
    <div class="ht-advance">${next(stage,all)}${restart()}</div>
    <div class="ht-inline ht-recap">${action("undo","한 수 전","undo")}${action("watch","다시 보기","film")}${action("card","기록 카드","save")}</div>`);
}
export function watchTemplate(stage){
  set("watch",`<div class="ht-result-line"><div class="ht-kicker">${icon("film")}배분 다시 보기</div>
    <button data-ht-go="${stage.tag}">직접 하기 ${icon("right")}</button></div>
    <h3 id="ht-gesture"></h3>
    <div id="ht-w-cards"></div>
    <p id="ht-w-score"></p>
    <div class="ht-transport">
      <button id="ht-prev" data-ht-act="prev" aria-label="한 시간 전">${icon("left")}</button>
      <button id="ht-play" data-ht-act="play">${icon("play")}재생</button>
      <button id="ht-next" data-ht-act="next" aria-label="한 시간 뒤">${icon("right")}</button>
      <button id="ht-tempo" data-ht-act="tempo" aria-description="재생 속도 바꾸기">1×</button>
    </div>
    <input type="range" id="ht-seek" min="0" max="${stage.count-1}" step="1" value="0" aria-label="배분 시간 이동">
    <p class="ht-foot">기록을 보는 동안 내 진행도는 바뀌지 않아요.</p>
    <div class="ht-inline">${action("agenda","시간표","clock")}${action("link","공유","share")}${action("card","카드","save")}</div>`);
}
export function watch(stage,stat){
  const {move,mark,row,option}=stat;
  text("gesture",word(move.id));
  set("w-cards",order.map(i=>`<div>
    <span>${building(i)}</span><strong>${move.state.grid[i]} → ${move.next.grid[i]}</strong>
    <small>공급 ${option.heat[i]} · 필요 ${row.demand[i]}</small></div>`).join(""));
  set("w-score",icon("bulb")+" +"+move.points+"점"+(stage.rules.bank?" · 축전지 "+move.next.charge+"/4":"")+" "+badge(row));
  $("prev").disabled=mark===0;$("next").disabled=mark===stage.count-1;
  $("seek").value=mark;
  $("seek").setAttribute("aria-valuetext",clock(row.k)+" · "+(mark+1)+"번째 배분 · "+word(move.id));
}

const ambient=r=>({air:r.air,feel:r.feel,wind:r.wind,k:r.k,day:r.day,hour:r.hour,
  windPower:turbines(r.wind),demand:loadFor(r),total:sum(loadFor(r))});
const sources=r=>'<a href="'+observation(r.day,r.hour)+'" target="_blank" rel="noreferrer">'+dayNumber(r.k)+'일 관측표 '+icon("arrow")+'</a>';
const shortAmount=n=>n===0?"같음":signed(n);
function detailRow(data,index,stat){
  const {row,alt}=data.match[index];
  const first=data.sameDay?row:ambient(row);
  const second=alt?(data.sameDay?alt:ambient(alt)):null;
  function line(r,step,primary){
    if(!r)return '<div class="ht-alt-row ht-absent">관측 없음</div>';
    const label=!primary&&data.blocked?.row.index===index&&!step?"중단":
      !step?"—":step.failed?"꺼짐":"+"+step.points;
    return `<div class="ht-alt-row">
      <b>${dayNumber(r.k)}일</b><span>${temp(r.feel)}</span><span>${r.demand.join(" · ")}</span>
      <span>+${r.windPower}</span><b>${label}</b>
    </div>`;
  }
  const title=time(row.hour)+" · "+(data.sameDay?word(stat.run.steps[index].id):"기상 조건만 비교");
  let footer=data.sameDay?"세 건물의 필요량은 마을 · 온실 · 역 순서예요.":"주민 부탁을 빼고 날씨만으로 계산한 필요량이에요.";
  if(second){
    const delta=first.total-second.total,wind=first.windPower-second.windPower;
    const swings=order.map(i=>first.demand[i]-second.demand[i]);
    const i=swings.reduce((a,b,j)=>Math.abs(b)>Math.abs(swings[a])?j:a,0);
    const insight=swings[i]?names[i]+" 필요량 "+signed(swings[i]):"필요량 같음";
    footer=dayNumber(second.k)+"일 대비 "+dayNumber(first.k)+"일 · "+insight+" · 풍력 "+shortAmount(wind);
    if(!delta&&!wind&&swings.every(n=>n===0))footer="기온이나 바람이 달라도 이 시간의 게임 조건은 같아요.";
    if(data.blocked?.row.index===index){
      const at=data.steps[index];
      if(at){
        const target=at.loss.indexOf(Math.max(...at.loss));
        footer=dayNumber(second.k)+"일 "+names[target]+" · 보유 "+at.state.grid[target]+" + 공급 "+second.options[at.id].heat[target]+" − 필요 "+second.demand[target]+" = "+at.raw[target]+".";
      }else footer=data.blocked.reason;
    }else if(data.blocked?.row.index<index)footer=dayNumber(second.k)+"일의 배분은 "+time(data.blocked.row.hour)+"에 멈췄어요.";
  }
  return `<div class="ht-alt-title">${title}</div>
    <div class="ht-alt-row ht-head"><span>날짜</span><span>체감</span><span>마을 · 온실 · 역</span><span>풍력</span><span>불빛</span></div>
    ${line(first,data.canSimulate?stat.run.steps[index]:null,true)}
    ${line(second,data.steps?.[index],false)}
    <p id="ht-pressure">${footer}</p>
    <div class="ht-inline">${sources(row)}${second?sources(alt):""}</div>`;
}
export function altDetails(stage,stat,data,i){
  const r=data.match[i].row;
  set("impact",detailRow(data,i,stat));
  $("impact-seek").value=i;
  $("impact-seek").setAttribute("aria-valuetext",clock(r.k));
  $("prior").disabled=i===0;$("after").disabled=i===stage.count-1;
  text("impact-clock",clock(r.k));
}
function story(stage,stat,data){
  const day=dayNumber(stage.start),alt=day===26?25:26;
  const my=stat.run.score+"점";
  if(!data.sameDay){
    const x=overlap(stage);
    const msg=x.count?"교대가 겹친 "+x.count+"시간을 비교했어요. 25일 대비 26일 필요량 "+shortAmount(x.load)+", 풍력 "+shortAmount(x.wind)+".":
      "자정을 넘긴 교대예요. 아래에서 다른 날 같은 시각의 관측값을 살펴보세요.";
    return ["이틀 사이, 필요한 열은?",msg,"배분 순서는 하루 단위로만 다시 계산해요."];
  }
  const info=alt+"일 대비 "+day+"일 · 필요량 "+shortAmount(data.load)+" · 풍력 "+shortAmount(data.wind);
  if(!data.canSimulate)return [alt+"일 같은 시각과 비교",
    alt+"일에는 관측값이 일부 없어 배분을 다시 계산하지 않았어요. "+data.pairs.length+"시간만 비교했어요.",info];
  if(data.blocked){
    return [alt+"일 "+time(data.blocked.row.hour)+"에 멈춰요",
      "같은 순서를 "+alt+"일에 적용하면 "+data.blocked.reason,info];
  }
  return [day+"일 "+my+" · "+alt+"일 "+data.score+"점",
    "두 날 모두 완주해요. 같은 설비와 순서로 "+data.total+"시간 중 "+data.changed+"시간의 게임 조건이 달라졌어요.",info];
}
export function recap(stage,stat){
  const data=compare(stage,stat.actions);
  const [headline,summary,info]=story(stage,stat,data);
  const cross=stage.number?direct(String(stage.number)+(stage.paired?"":"/25"),(stage.paired?"26":"25")+"일에 직접 도전","ht-pair"):"";
  const title=data.sameDay?"같은 순서로 다른 날에 보낸다면":"이틀의 관측 기록";
  set("review",`<section class="ht-fork">
      <div><span class="ht-kicker">${icon("compare")}${title}</span><h3>${headline}</h3>
        <p>${summary}</p><p class="ht-summary">${info}</p>${cross}
      </div>
      <div class="ht-diff">
        <div class="ht-positions">
          <button id="ht-prior" aria-label="비교 한 시간 전">${icon("left")}</button>
          <span id="ht-impact-clock"></span>
          <input type="range" min="0" max="${stage.count-1}" step="1" id="ht-impact-seek" aria-label="두 날 비교 시각">
          <button id="ht-after" aria-label="비교 한 시간 뒤">${icon("right")}</button></div>
        <div id="ht-impact"></div>
      </div>
    </section>
    ${stat.viewer?"":`<section class="ht-sharebox">
      <div><h3>나의 교대일지</h3><p>배분 순서와 해당 교대가 들어간 링크예요. 내 다른 기록은 공유되지 않아요.</p></div>
      <div>${action("link","내 배분 공유","share")}${action("agenda","시간표","clock")}</div></section>`}`);
  const seek=n=>altDetails(stage,stat,data,n);
  const at=$("impact-seek");
  $("after").onclick=()=>seek(+at.value+1);
  $("prior").onclick=()=>seek(+at.value-1);
  at.oninput=()=>seek(+at.value);
  seek(data.blocked?.row.index??stage.focus);
}
export const replayURL=(stage,stat)=>CANONICAL+sharePlan(stage.tag,stat.actions);
