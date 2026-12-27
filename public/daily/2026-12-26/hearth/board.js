
import {display,windName,observation,fragment} from "../model.js";
import {reading,sky} from "../base/weather.js";
import {names,fullNames,order,clock,clockHour,dayNumber,actual} from "./weather.js";
import {other,shortage} from "./review.js";
import {advance} from "./circuit.js";
import {interval} from "./routes.js";
import {$,icon,icons,text,set,pressed} from "./panel.js";

const describe=(node,title)=>{
  node.removeAttribute("aria-label");node.title=title;
  node.setAttribute("aria-description",title);
};
export const temp=n=>display(n,"°C");
export const signed=n=>(n>0?"+":n<0?"−":"")+Math.abs(n);
export const fmt=n=>n<0?"−"+Math.abs(n):String(n);
export const building=i=>icon(icons[i])+names[i];
export function badge(row){
  return (row.request<0?"":'<span class="ht-letter">'+icon("letter")+names[row.request]+' 부탁</span>')+
    (row.off<0?"":'<span class="ht-zone">'+icon("tool")+names[row.off]+' 점검</span>');
}
export function comparison(a,b){
  if(a==null||b==null)return "같은 시각의 비교 기록이 없어요.";
  const d=a-b;
  return d===0?"두 날의 체감온도는 같았어요.":"체감온도가 "+temp(Math.abs(d))+(d<0?" 낮았어요.":" 높았어요.");
}
export function note(stage){
  const row=stage.rows[stage.focus],v=actual(stage.station,other(row.k));
  const target={...row,id:stage.id,metric:1};
  const who=stage.station.name;
  const hint=stage.number?stage.call:"이 구간에서 체감온도가 가장 낮은 시간은 "+clock(row.k)+"예요. 시간표로 필요한 열과 점검 순서를 살펴보세요.";
  const chapter=stage.number?(stage.paired?"25일 교대 · ":"")+"제"+stage.number+"장":"자유 교대";
  set("subject",icon("letter")+chapter+" · "+interval(stage));
  text("episode",stage.number?stage.title:who+"의 "+stage.count+"시간 · "+stage.title);
  text("story",hint);
  const peer=row.day==="now"?"25일":"26일";
  const detail=v?peer+" 같은 시각보다 "+comparison(row.feel,v.feel):comparison(row.feel,null);
  set("focus-note",`<b>${icon("pin")}${who} · ${clock(row.k)}</b>
    <p>기온 ${temp(row.air)} · 체감 ${temp(row.feel)}<br>${v?.feel===row.feel?comparison(row.feel,v.feel):detail}</p>
    <a href="${observation(row.day,row.hour)}" target="_blank" rel="noreferrer">기상청 관측표 ${icon("arrow")}</a>`);
  $("map").href=fragment(target);
  $("base").href="#base/"+stage.id+"/"+dayNumber(row.k)+"/"+row.hour;
}
function strip(stage,mark){
  const count=Math.min(4,stage.count);
  const start=Math.min(mark,stage.count-count);
  const list=stage.rows.slice(start,start+count);
  const item=row=>{
    const status=row.index===mark?"now":row.index<mark?"past":"next";
    const evt=row.request>=0?icon("letter"):row.off>=0?icon("tool"):"";
    const desc=clock(row.k)+" · 공급 "+row.power+" · 필요 "+row.total+" · 상세 시간표";
    return `<button data-ht-turn="${row.index}" data-when="${status}" aria-description="${desc}">
      <span>${clockHour(row.k)}시${evt}</span><b>${row.power} <i>/</i> ${row.total}</b></button>`;
  };
  set("skyline",'<span>공급<br>필요</span>'+list.map(item).join(""));
}
function place(stage,stat,i){
  const {state,row,option,move,inactive}=stat;
  const now=state.grid[i];
  const sent=option?.heat[i],after=move?.next.grid[i],need=row.demand[i];
  const failed=move&&move.loss[i];
  const zone=row.off===i,request=row.request===i;
  const selected=option?.main===i,bank=option?.boost&&option?.residual===i;
  const types=selected?"first":option?.second===i?"second":bank?"boost":"none";
  const output=$("out-"+i),sign=$("site-"+i);
  const title=fullNames[i]+". 열 "+now+", 필요 "+need+
    (request?", 주민 부탁":"")+(zone?", 첫째 배관 점검":"")+
    (option?", 공급 "+sent+", 남는 열 "+after+(failed?", 부족 "+failed:""):"")+".";
  for(const el of [output,sign]){
    pressed(el,selected);el.dataset.order=types;
    el.dataset.stock=failed?"empty":(after??now)<=2?"low":(after??now)>=6?"high":"mid";
    el.disabled=inactive||zone;
    describe(el,title+(inactive?"":zone?"":" 먼저 보내기"));
    el.classList.toggle("ht-asked",request);
  }
  const supply=option?(sent?"+"+sent:"0"):"";
  const iconTag=zone?icon("tool"):request?icon("letter"):"";
  sign.querySelector("span").innerHTML=iconTag+names[i]+(supply?" "+supply:"");
  sign.classList.toggle("ht-flag",!!iconTag||!!sent);
  set("send-"+i,zone&&!option?"점검":!option&&request?iconTag+"부탁":bank?icon("battery")+supply:supply);
  const afterMark=option?' <i>→</i> <b>'+after+'</b>':'<small>/ 9</small>';
  set("balance-"+i,'<span>'+now+'</span>'+afterMark);
  const remaining=now-need;
  const math=option?"필요 "+need+(failed?" · "+failed+" 부족":move.overflow[i]?" · 초과 "+move.overflow[i]:""):
    "필요 "+need+(remaining<1?" · 긴급":"");
  text("math-"+i,math);
  const gauge=$("gauge-"+i);
  [...gauge.children].forEach((bar,j)=>{
    bar.className=j<(after??now)?(j<now?"held":"more"):j<now?"less":"";
  });
}
function flags({row,option,main,run}){
  const active=row.request>=0,stock=row.off>=0;
  if(active||stock){
    return badge(row)+(active?"<span>열 6 이상 남기면 +3점</span>":"<span>첫째로 보낼 수 없어요</span>");
  }
  if(!option)return run.index?"먼저 데울 곳을 고르세요.":"세 곳 모두 열이 1 이상 남아야 해요.";
  return icon("checkmark")+"<span>가장 먼저 "+names[main]+"에 "+row.lead+", 다음은 "+names[option.second]+"에 "+row.tail+"</span>";
}
function prompt(stage,{row,move,option,run,state,boost}){
  if(!option){
    const urgent=order.filter(i=>state.grid[i]<=row.demand[i]);
    if(!row.legal.some(v=>advance(row,state,v.id)?.failed===false))return "지금은 모두 지킬 수 없어요. 힌트로 돌아갈 때를 찾으세요.";
    if(urgent.length===3)return boost?"먼저 보낼 건물을 선택하세요.":"세 곳 모두 급해요. 축전지를 켜 주세요.";
    if(urgent.length)return urgent.map(i=>names[i]).join("·")+"에 열을 보내야 불이 꺼지지 않아요.";
    if(stage.number===7&&!run.index)return "첫째를 고른 뒤 둘째 순서를 바꿀 수 있어요.";
    return !run.index&&stage.number===1?"건물을 누르면 옆 건물까지 함께 데워요.":"건물을 고르면 남을 열을 미리 볼 수 있어요.";
  }
  if(move.failed)return shortage(move)+" 부족 · 이대로 보내면 불이 꺼져요.";
  if(move.refund)return icon("battery")+"축전지 +"+move.refund+" 충전 · 남은 열 "+move.next.charge;
  if(move.bonus)return icon("letter")+names[row.request]+"의 부탁 성공 예정 · 추가 3점 포함";
  if(move.waste)return "열 "+move.waste+"만큼 넘쳐요. 순서를 바꿔 보세요.";
  return names[option.main]+" → "+names[option.second]+
    (option.boost?" · "+names[option.residual]+"에 축전지":" · "+names[option.residual]+"에는 보내지 않아요.");
}
export function controls(stage,stat){
  const {row,move,option,main,state,run,advice,boost,flip,canRedo}=stat;
  const chapter=stage.number?"제"+stage.number+"장":"자유 교대";
  const title=stage.number?stage.title:stage.station.name+" · "+stage.title;
  set("duties",'<span>'+chapter+' · '+(run.index+1)+" / "+stage.count+'시간</span><strong>'+title+'</strong><i><b style="width:'+run.index/stage.count*100+'%"></b></i>');
  set("power",icon("bolt")+"발전 "+row.power);
  text("watts","기본 "+row.source+" + 풍력 "+row.windPower);
  const labelText=flags(stat);
  set("brief",labelText);
  $("optional").hidden=!stage.rules.reverse&&!stage.rules.bank;
  $("flip").hidden=!stage.rules.reverse;
  $("bank").hidden=!stage.rules.bank;
  $("flip").disabled=main===null;
  pressed($("flip"),flip);pressed($("bank"),boost);
  $("flip").querySelector("span").textContent="둘째 바꾸기"+(option?" · "+names[option.second]:"");
  $("bank").querySelector("span").textContent="축전지 "+state.charge+"/4"+(boost?" 켬":"");
  $("bank").disabled=state.charge<2;
  describe($("bank"),"축전지 "+state.charge+" / 4 · "+(state.charge<2?"2 이상 필요":boost?"사용 취소":"열 2 사용"));
  set("message",prompt(stage,stat));
  $("message").classList.toggle("ht-unsafe",!!move?.failed);
  $("send").disabled=!option;
  $("send").classList.toggle("ht-alerting",!!move?.failed);
  set("send",option?move.failed?"그대로 보내기":clockHour(row.k)+"시 열 보내기 "+icon("bulb")+"+"+move.points:"먼저 보낼 곳 선택");
  $("undo").disabled=!run.index;$("redo").disabled=!canRedo;
  $("reset").disabled=!run.index&&!canRedo&&!option;
  advisor(advice);
}

export function adviceBlock(advice){
  const {rewind,parts,at,max}=advice;
  return `<div><b>${icon("bulb")}${rewind?"다시 시작할 수 있는 가장 가까운 때":at+" 힌트"}</b>
    <button data-ht-act="dismiss" aria-label="힌트 닫기">${icon("close")}</button></div>
    <p>${rewind?rewind+"시간 전 "+at+"부터 바꿔야 완주할 수 있어요. ":""}${parts.join(" ")}</p>
    <div><span>도달 가능 ${max}점</span>
      <button data-ht-act="use">${rewind?"되돌려서 ":""}추천 순서 보기 ${icon("right")}</button></div>`;
}
function advisor(advice){
  $("advisor").hidden=!advice;
  set("advisor",advice?adviceBlock(advice):"");
}
export function board(stations,stage,stat,progress,scene,animate=false){
  const {state,row,score,move,option,mark,inactive,viewer,run}=stat;
  text("level",(stage.number?stage.number+"장":"자유")+" · "+stage.station.name);
  describe($("route"),stage.station.name+" · "+(stage.number?"제"+stage.number+"장 · 이야기 목록 보기":"자유 교대 설정"));
  set("time",`<b>${clock(row.k)}</b><span>${mark+1} / ${stage.count}</span>`);
  $("score").querySelector("span").textContent=score+" / "+stage.max;
  describe($("score"),"불빛 "+score+"점 · 최고 가능 "+stage.max+"점 · 별 기준");
  set("stars",icon("star")+progress.stars+" / 96 · 우편함");
  text("air",temp(row.air));text("feel",temp(row.feel));text("wind",display(row.wind," m/s"));
  describe($("current"),stage.station.name+" "+clock(row.k)+" · 기온 "+temp(row.air)+" · 체감 "+temp(row.feel)+" · "+
    windName(row.dir)+" "+display(row.wind,"m/s")+" · 관측표와 게임 규칙 보기");
  strip(stage,mark);
  $("control").hidden=inactive;
  $("result").hidden=viewer||!inactive;
  $("watch").hidden=!viewer;
  $("markers").hidden=inactive;
  for(const i of order)place(stage,stat,i);
  if(!inactive)controls(stage,stat);
  else advisor(null);
  const final=inactive&&move;
  const readingNow=reading(stations,{id:stage.id,day:row.day,hour:row.hour});
  const data={...sky(readingNow),grid:final?move.next.grid:state.grid,
    heat:option?option.heat:[0,0,0],power:row.power,scores:progress.scores,
    twins:progress.twins,main:option?.main??-1};
  scene.update(data,animate);
  $("app").dataset.mode=viewer?"watch":run.done?"won":run.fail?"lost":"play";
  $("app").dataset.turn=String(mark);
  $("app").dataset.tag=stage.tag;
}
