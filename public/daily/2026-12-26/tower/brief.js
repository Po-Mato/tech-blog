import {dayTitle,display,fragment,observation,time,windName} from "../model.js";
import {boardKey,dayNo,gameHash,otherDay,tally} from "./game.js";
import {chapterOf,operations,sections} from "./campaign.js";
import {icon,pad,rating,sign} from "./panel.js";

const degrees=n=>display(n,"°C");
const stamp=(board,day)=>boardKey(board.spec.number,day);
export const wind=(speed,dir)=>windName(dir)+" "+display(speed," m/s");
export const moveLabel=(n,suffix="")=>n<0?Math.abs(n)+suffix+" 절약":n>0?n+suffix+" 더 사용":"같음";
const link=(board,day,content)=>'<a href="'+gameHash(board.spec.number,day)+'" data-action="switch">'+content+icon("right")+'</a>';

export function opsMenu(board,data,day,part){
  const sum=tally(data.records,day);
  const tabs=["now","prev"].map(d=>'<button data-date="'+d+'" aria-pressed="'+(d===day)+'">'+dayTitle(d)+'</button>').join("");
  const menu=sections.map((s,i)=>'<button data-part="'+i+'" aria-pressed="'+(part===i)+'">'+(i+1)+'장 <span>'+sum.chapters[i]+'/6</span></button>').join("");
  const slots=operations.filter(r=>chapterOf(r.number)===part).map(op=>{
    const key=boardKey(op.number,day),record=data.records[key],draft=data.plans[key];
    const same=board.spec.number===op.number&&day===board.day;
    const note=draft&&draft.length<op.ids.length?"진행 "+draft.length+"/"+op.ids.length:record?"최저 "+record.spent:"목적지 "+(op.ids.length-1)+"곳";
    return '<a class="t-slot" data-job="'+op.number+'" href="'+gameHash(op.number,day)+'"'+(same?' aria-current="step"':'')+'><span>'+pad(op.number)+'</span>'+
      '<div><b>'+op.name+'</b><small>'+time(op.start)+'–'+time(op.start+op.ids.length)+' · '+note+'</small></div>'+
      rating(record?.grade||0)+icon("right")+'</a>';
  }).join("");
  return '<div class="t-switch"><div class="t-tabs">'+tabs+'</div><strong>완료 '+sum.total+'/24 · 별 '+sum.signals+'/72</strong></div>'+
    '<div class="t-parts">'+menu+'</div><h3>'+sections[part]+'</h3><div class="t-slots">'+slots+'</div>'+
    '<p>어느 작전이든 바로 시작할 수 있어요. 26일과 25일의 진행 기록과 최저 비용은 따로 남아요.</p>';
}
export function dayChooser(board,data){
  return '<p>같은 지점과 시간에 두 날의 실제 기온과 바람을 적용해요. 날짜마다 플레이가 따로 저장돼요.</p>'+
    ["now","prev"].map(day=>{
      const key=stamp(board,day),saved=data.records[key],plan=data.plans[key];
      const label=(day===board.day?"현재 날짜":day==="now"?"한파 당일":"전날")+(saved?" · 최저 "+saved.spent:plan?.length?" · 이어 하기":"");
      return '<a class="t-slot" data-job="'+board.spec.number+'" href="'+gameHash(board.spec.number,day)+'"'+(day===board.day?' aria-current="step"':'')+
        '><div><b>12월 '+dayTitle(day)+'</b><small>'+label+'</small></div>'+rating(saved?.grade||0)+icon("right")+'</a>';
    }).join("");
}
export function weatherTable(board,state,index,day){
  const station=board.nodes[index];
  const choices=board.nodes.map((s,i)=>'<option value="'+i+'"'+(i===index?' selected':'')+'>'+s.name+(i===0?" · 기지":"")+'</option>').join("");
  const range=board.start+state.step+1,slot=board.due[index];
  const rows=[];
  for(let h=board.start;h<=board.start+board.n;h++){
    const [temp,feel,speed,dir]=station[day][h];
    const url=fragment({id:station.id,hour:h,day,metric:1});
    rows.push('<tr'+(range===h?' class="t-soon"':'')+'><th scope="row"><a href="'+url+'" aria-label="'+time(h)+' '+station.name+' 지도 열기">'+
      time(h)+icon("arrow")+'</a>'+(h===slot?' <small>교신</small>':'')+'</th><td>'+display(temp)+'</td><td>'+display(feel)+'</td><td>'+windName(dir)+' '+display(speed)+'</td></tr>');
  }
  return '<div class="t-switch"><select aria-label="관측표 지점" id="t-table-place">'+choices+'</select><div class="t-tabs">'+
    ["now","prev"].map(d=>'<button data-weather="'+d+'" aria-pressed="'+(d===day)+'">'+dayTitle(d)+'</button>').join("")+'</div></div>'+
    '<table class="t-weather-list"><caption class="sr">'+station.name+' '+dayTitle(day)+' 기상청 정시 자료</caption>'+
    '<thead><tr><th scope="col">시각</th><th scope="col">기온</th><th scope="col">체감</th><th scope="col">바람</th></tr></thead><tbody>'+rows.join("")+'</tbody></table>'+
    '<p>기온과 체감온도는 °C, 풍속은 m/s입니다. '+(state.done?"":"강조한 줄은 다음 도착 시각이에요. ")+'시각을 누르면 지도로 이동해요.</p>'+
    '<a class="t-source" rel="noreferrer" target="_blank" href="'+observation(day,Math.min(range,board.start+board.n))+'">기상청 관측표 '+icon("arrow")+'</a>';
}

export function story(board,archive){
  const [id,hour]=board.spec.watch;
  const station=board.nodes.find(v=>v.id===id),day=dayNo(board.day);
  const [air,feel,speed,dir]=station.now[hour],old=station.prev[hour];
  const change=Math.abs(feel-old[1]),snow=archive[id].snow[hour+24];
  const label=!change?"전날과 체감온도가 같았어요.":"전날 같은 시각보다 "+degrees(change)+(feel<old[1]?" 낮았어요.":" 높았어요.");
  const extra=Number.isInteger(snow)&&snow>0?" 쌓여 있는 눈의 깊이는 "+display(snow," cm")+"였어요.":"";
  const info=feel>old[1]&&air<old[0]?"기온은 더 낮았지만 바람이 "+display(old[2]," m/s")+"에서 "+display(speed," m/s")+"로 약해졌어요.":
    "기온은 "+degrees(air)+", 바람은 "+wind(speed,dir)+"였어요.";
  return '<div class="t-kicker">'+icon("pin")+' 26일 '+station.name+' '+time(hour)+'</div>'+
    '<h3>체감온도 '+degrees(feel)+'</h3><p>'+label+' '+info+extra+'</p>'+
    '<div class="t-links"><a href="#replay/'+id+'/26/'+hour+'/1/50">전날과 비교 '+icon("right")+'</a>'+
    '<a href="#flight/s/'+id+'/'+day+'/'+hour+'">'+day+'일 이 시각 3D 비행 '+icon("fly")+'</a></div>';
}
export function progress(board,data){
  const sums=tally(data.records,board.day);
  const {number}=board.spec;
  const saved=data.records[boardKey(number,board.day)];
  const label=saved?"내 최저 "+saved.spent+" · ":"";
  return '<div class="t-kicker">'+icon("list")+' '+dayTitle(board.day)+' · 완료 '+sums.total+'/24 · 별 '+sums.signals+'/72</div>'+
    '<h3>'+label+'목표 '+board.best+'</h3><p>에너지를 '+board.budget+' 이하로 쓰면 성공, '+board.best+'만 쓰면 별 세 개예요.</p><p>'+board.spec.tip+'</p>'+
    '<div class="t-links"><button data-action="menu">작전 목록 '+icon("right")+'</button>'+
    (saved?'<button data-action="record">내 최저 경로 '+icon("right")+'</button>':link(board,otherDay(board.day),dayTitle(otherDay(board.day))+" 도전"))+'</div>';
}
export function journey(board,state){
  return [{to:0,hour:board.start},...state.path].map((p,index)=>
    (index?icon("right"):"")+'<a href="'+fragment({id:board.nodes[p.to].id,hour:p.hour,day:board.day,metric:1})+'">'+
    '<small>'+time(p.hour)+'</small><b>'+board.nodes[p.to].name+'</b>'+
    '<span>'+(index?(p.shield?icon("shield"):icon("flash"))+p.cost:"출발")+'</span></a>').join("");
}

export function duel(comparison){
  const {now,prev,delta}=comparison;
  const line=(title,n)=>'<div><span>'+title+'</span><strong>'+icon("flash")+n+'</strong></div>';
  return '<div class="t-duel">'+line("25일",prev.spent)+icon("right")+line("26일",now.spent)+
    '<b>26일에 '+(delta===0?"같은 양 사용":moveLabel(delta))+'</b></div>';
}
export function fareText(entry){
  const {item:t,shield,cost}=entry;
  const heat=shield?0:t.heat;
  const breeze=shield?Math.min(0,t.gust):t.gust;
  return "거리 "+t.travel+" · 추위 +"+heat+" · 바람 "+sign(breeze)+
    (shield?" · 방한막 사용":"")+(t.travel+heat+breeze<1?" · 최소 비용":"")+" = "+cost;
}
export function analysis(board,state,comparison,personal,review=""){
  const rows=comparison.legs.map(({now,prev,delta},index)=>{
    const to=board.nodes[now.to],from=board.nodes[now.from];
    const item=(day,leg)=>'<div><b>'+dayTitle(day)+'</b> '+degrees(leg.item.air)+' · '+wind(leg.item.speed,leg.item.dir)+
      '<p>'+fareText(leg)+'</p></div>';
    return '<details class="t-leg"'+(comparison.most.now===now?' open':'')+'>'+
      '<summary><span><small>'+time(now.hour)+' · '+now.item.km+' km</small><b>'+from.name+' '+icon("right")+' '+to.name+'</b></span>'+
      '<strong>'+prev.cost+' → '+now.cost+'</strong><span class="t-change" data-good="'+(delta<=0)+'">'+sign(delta)+'</span>'+icon("down")+'</summary>'+
      '<div>'+item("prev",prev)+item("now",now)+'<a href="#replay/'+to.id+'/26/'+now.hour+'/0/50">두 날의 지도 보기 '+icon("right")+'</a>'+
      '<a href="#lab/'+to.id+'/'+dayNo(board.day)+'/'+now.hour+'">바람 실험 '+icon("right")+'</a>'+
      (!personal?'<button data-cut="'+index+'">이 구간부터 다시 '+icon("undo")+'</button>':'')+'</div></details>';
  }).join("");
  const dist=state.path.reduce((a,p)=>a+p.item.km,0);
  return '<h3>'+board.spec.name+' · '+dist+' km</h3><p>같은 순서, 같은 시각, 같은 방한막 선택으로 두 날의 게임 비용을 비교했어요.'+
    (state.done?"":" 지금까지 이동한 구간만 포함해요.")+'</p>'+duel(comparison)+
    '<p>각 구간에서 25일 → 26일 순으로 표시해요. 숫자를 눌러 추위와 바람의 영향을 확인하세요.</p>'+
    rows+review+'<div class="t-links">'+link(board,otherDay(board.day),dayTitle(otherDay(board.day))+" 도전")+
    (state.done?'<button data-action="'+(personal?"save-best":"save")+'">항로 카드 저장 '+icon("save")+'</button>':'')+'</div>';
}
export function receipt(board,state,comparison,stars,newBest){
  const n=board.spec.number,ahead=n<operations.length;
  const linkNext=stars&&ahead?'<a class="t-go" href="'+gameHash(n+1,board.day)+'">다음 작전 '+icon("right")+'</a>':
    stars?'<button class="t-go" data-action="menu">전체 작전 보기 '+icon("list")+'</button>':
    '<button class="t-go" data-action="rewind">'+icon("undo")+' 가능한 지점까지 취소</button>';
  const title=!stars?"에너지 부족":stars===3?"최적 항로 발견":"기지 복귀 성공";
  const summary=stars?(state.spent===board.best?"가능한 최소 비용이에요.":(state.spent-board.best)+"만 더 줄이면 별 세 개예요."):
    "한도를 "+(state.spent-board.budget)+" 넘었어요. 경로를 바꿔 보세요.";
  return '<div class="t-result-head">'+rating(stars)+(newBest?'<span>내 최고 기록</span>':'')+'</div>'+
    '<h3 id="t-outcome" tabindex="-1">'+title+'</h3>'+
    '<p>사용 '+state.spent+' / '+board.budget+' · '+summary+'</p>'+
    '<div class="t-comparison"><h4>같은 항로, 다른 하루</h4>'+duel(comparison)+
    '<button data-action="details">어느 구간에서 달라졌을까? '+icon("right")+'</button></div>'+
    '<div class="t-links">'+link(board,otherDay(board.day),dayTitle(otherDay(board.day))+" 도전")+
    '<button data-action="save">'+icon("save")+' 항로 카드</button></div>'+
    linkNext+'<button id="t-retry" data-action="retry">'+icon("reset")+' 같은 작전 다시 하기</button>';
}

export function forkReport(board,fork,loss,personal){
  const name=id=>board.nodes[id].name;
  const messages=[];
  if(loss){
    const start=time(loss.hour-1)+" "+name(loss.from);
    const advice=name(loss.suggested)+" "+(board.packs?(loss.shield?"방향에 방한막을 쓰고":"방향에 방한막을 쓰지 않고"):"방향으로");
    messages.push('<div class="t-fix"><b>처음 비용이 늘어난 선택 · '+start+'</b>'+
      '<p>'+name(loss.to)+' 구간을 선택하자 가능한 최저 합계가 '+loss.extra+' 늘었어요. 여기서 '+advice+' 출발하면 최저 '+loss.minimum+'으로 귀환할 수 있어요.</p>'+
      (personal?'':'<button data-fix="'+loss.index+'">'+icon("undo")+' 이 선택부터 바꿔 보기</button>')+'</div>');
  }
  if(!fork)return messages.join("");
  const [prev,now]=fork.paths;
  const first=name(prev.order[fork.index]),second=name(now.order[fork.index]);
  const row=({order,prev,now},tag)=>'<div><b>'+tag+'</b><span>'+prev.spent+'</span><span>'+now.spent+'</span></div>'+
    '<p>'+[0,...order].map(name).join(" → ")+'</p>';
  messages.push('<details class="t-fork"><summary>'+icon("route")+' 날씨가 바꾼 최적 항로 '+icon("down")+'</summary>'+
    '<p>'+time(fork.hour)+' '+name(fork.from)+'에서 길이 갈려요. 25일의 최적 항로는 '+first+' 방향, 26일은 '+second+' 방향으로 이어져요.</p>'+
    '<div class="t-orders"><div><span>방문 순서</span><span>25일</span><span>26일</span></div>'+
    row(prev,"25일 최저")+row(now,"26일 최저")+'</div>'+
    '<p>각 날짜에서 최소 비용의 순서를 하나씩 골랐어요. 순서만 고정하고, 방한막이 있으면 각 날짜에 가장 유리한 구간에 썼어요.</p></details>');
  return messages.join("");
}
