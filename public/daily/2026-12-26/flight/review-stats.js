import {display,time,dayTitle,windName} from "../model.js";
import {icon} from "./panel.js?v=7";
import {contrast,difficulties,outcome,correction} from "./review-data.js?v=7";

export function analysisPanel(){
  return [
    '<dialog class="f-dialog" id="v-analysis" aria-labelledby="v-heading">',
      '<div class="dialog-head"><h2 id="v-heading">비행 분석</h2><button id="v-close" aria-label="분석 닫기">'+icon("close")+'</button></div>',
      '<div class="v-paper">',
        '<div class="v-tabs" role="group" aria-label="비교 기준" id="v-variants"></div>',
        '<div class="v-summary" aria-live="polite"><p id="v-where"></p>',
          '<h3 id="v-lead"></h3><p id="v-story"></p>',
        '</div>',
        '<table id="v-table"></table>',
        '<div class="v-graph-head"><h3>남은 열</h3><span id="v-seconds"></span></div>',
        '<div class="v-plot" id="v-plot"></div>',
        '<p id="v-find"></p>',
        '<div class="v-choices">',
          '<button class="f-go" id="v-fork">'+icon("film")+'<span id="v-fork-title"></span></button>',
          '<button id="v-weather">'+icon("split")+'<span id="v-jump"></span></button>',
        '</div>',
        '<button id="v-train"></button>',
        '<details id="v-more"><summary>고리별 통과 기록</summary><p id="v-hint"></p>',
          '<div id="v-list"></div>',
        '</details>',
        '<p class="v-small" id="v-explain"></p>',
        '<p class="v-small"><span id="v-method"></span> 기온은 열 소모에, 바람은 이동 속도와 방향에 영향을 줘요. 한쪽 비행이 먼저 끝나면 그때까지만 비교해요. 조작 기록은 이 화면에서만 쓰며 따로 저장하거나 전송하지 않아요.</p>',
      '</div>',
    '</dialog>'
  ].join("");
}
const date=c=>dayTitle(c.route.day);
const shown=g=>["놓침","통과","정중앙"][outcome(g)]||"—";
const wind=w=>windName(w.dir)+" "+display(w.speed," m/s");
const observed=t=>t.id==="still"?"무풍":date(t.course);
function line(t,until,last){
  // Preserve sharp drops and changes from collected rings, even on touch screens.
  const d=["M0 0"];
  let prev=t.samples[0],old=0;
  for(const point of t.samples){
    if(point.elapsed>=until)break;
    const x=point.elapsed/until*500;
    if(x<old+2&&Math.abs(point.energy-prev.energy)<.6)continue;
    if(Math.abs(point.energy-prev.energy)>=1&&point.elapsed>prev.elapsed){
      d.push("L"+x.toFixed(2)+" "+(100-prev.energy).toFixed(2));
    }
    d.push("L"+x.toFixed(2)+" "+(100-point.energy).toFixed(2));
    prev=point;old=x;
  }
  d.push("L500 "+(100-last.energy).toFixed(2));
  return d.join(" ");
}
function graph(own,sim,{a,b,duration}){
  const path=(track,frame,cls)=>'<path class="'+cls+'" d="'+line(track,duration,frame)+'" vector-effect="non-scaling-stroke"/>';
  const caption=own.title+" "+Math.round(a.energy)+"%, "+sim.title+" "+Math.round(b.energy)+"%";
  return '<span>100%</span><span>50%</span><span>0%</span><svg role="img" aria-label="남은 열 변화. 마지막 값은 '+caption+'" viewBox="-2 -3 504 106" preserveAspectRatio="none">'+
    '<path class="v-grid" d="M0 0H500M0 50H500M0 100H500M125 0V100M250 0V100M375 0V100"/>'+
    path(own,a,"v-own")+path(sim,b,"v-test")+'</svg>';
}
const row=(name,x,y)=>'<tr><th scope="row">'+name+'</th><td>'+x+'</td><td>'+y+'</td></tr>';
function table(own,sim,{a,b}){
  const x=own.course.weather,y=sim.course.weather;
  return '<caption class="sr">관측 조건에 따른 비행 결과 대조</caption>'+
    '<thead><tr><th scope="col">비교 항목</th><th scope="col">'+own.title+'</th><th scope="col">'+sim.title+'</th></tr></thead>'+
    '<tbody>'+row("기온",display(x.air,"°C"),display(y.air,"°C"))+
      row("바람",wind(x),sim.id==="still"?"무풍 0 m/s":wind(y))+
      row("진행률",Math.floor(100*a.distance/a.course.length)+"%",Math.floor(100*b.distance/b.course.length)+"%")+
      row("고리 통과",a.caught+"개",b.caught+"개")+
      row("정중앙",a.center+"개",b.center+"개")+
      row("충돌",a.hits+"회",b.hits+"회")+
      row("남은 열",Math.round(a.energy)+"%",Math.round(b.energy)+"%")+'</tbody>';
}
function summary(sim,{a,b}){
  const label=observed(sim);
  const base=label+(sim.id==="still"?"이면 ":" 조건에선 ");
  const margin=b.caught-a.caught,heat=Math.round(b.energy)-Math.round(a.energy);
  if(margin)return base+"고리 "+Math.abs(margin)+"개를 "+(margin>0?"더":"덜")+" 통과해요";
  if(heat)return base+"열이 "+Math.abs(heat)+"%p "+(heat>0?"더":"덜")+" 남아요";
  return "두 비행 모두 고리 "+b.caught+"개를 통과해요";
}
function explain(own,sim){
  const {weather:x,velocity:speed}=own.course,{weather:y,velocity:other}=sim.course;
  const pace=Math.round((other/speed-1)*1000)/10,air=y.air-x.air;
  const cause=sim.id==="still"?"기온은 그대로 두고 바람만 멈췄어요.":
    !air?"같은 시각의 기온은 같았어요.":date(sim.course)+" 기온은 "+date(own.course)+"보다 "+display(Math.abs(air),"°C ")+(air>0?"높았어요.":"낮았어요.");
  const effect=pace?"전진 속도는 "+Math.abs(pace).toFixed(1)+"% "+(pace>0?"빨라져요.":"느려져요."):"전진 속도는 거의 같아요.";
  const wind=Math.abs(y.cross-x.cross);
  return cause+" "+effect+(Math.abs(pace)>=.5?" 같은 때에 방향을 바꿔도 고리에 닿는 시점이 달라져요.":wind>=.3?" 옆바람은 "+wind.toFixed(1)+" m/s 차이가 나요.":"");
}
function gap({first,different},demo){
  if(!first)return "두 비행에서 같은 고리의 통과 판정이 일치했어요.";
  const {x,y}=first;
  return "판정이 다른 고리 "+different+"개 중 "+x.num+"번을 확인해 보세요. "+(demo?"시범":"내 비행")+"은 ‘"+shown(x)+"’, 비교 비행은 ‘"+shown(y)+"’입니다.";
}
function milestones(own,sim,{a,b}){
  const rows=[];
  for(let i=0;i<Math.max(a.next,b.next);i++){
    const x=i<a.next?own.gates[i]:null,y=i<b.next?sim.gates[i]:null;
    const num=i+1;
    const cell=(g,t)=>'<span data-result="'+outcome(g)+'">'+shown(g)+
      (t.hazards.some(h=>h.num===num&&h.type==="hit")?" · 충돌":"")+'</span>';
    const hit=t=>t.hazards.some(h=>h.num===num&&h.type==="hit");
    const different=outcome(x)!==outcome(y)||hit(own)!==hit(sim);
    rows.push('<button data-gate="'+i+'" class="'+(different?"v-different":"")+'"><b>'+num+'번'+
      ((x||y).heat?' '+icon("heat"):'')+'</b>'+cell(x,own)+cell(y,sim)+icon("right")+'</button>');
  }
  return '<div class="v-gates-caption"><span>고리</span><span>'+own.title+'</span><span>'+sim.title+'</span></div>'+rows.join("");
}

export function insights({el,follow,show}){
  const dialog=el("analysis"),set=(id,s)=>{el(id).textContent=s};
  let tracks,own,sim,pair;
  function jumpTo(track,at,compare=false){
    dialog.close();show(track,at,compare);
  }
  function render(t){
    sim=t;pair=contrast(own,sim);
    const calm=t.id==="still";
    const {station,hour}=own.course;
    dialog.dataset.reference=t.id;
    for(const b of el("variants").children)b.setAttribute("aria-pressed",b.dataset.mode===t.id);
    const secs=pair.duration.toFixed(1);
    set("where",station.name+" · "+time(hour)+" · 같은 "+secs+"초 동안"+(own.result.practice?" · 연습":""));
    set("lead",summary(sim,pair));set("story",explain(own,sim));
    el("table").innerHTML=table(own,sim,pair);
    set("seconds","출발 ~ "+secs+"초");
    el("plot").innerHTML=graph(own,sim,pair);
    set("find",gap(pair,own.demo));
    set("method",own.demo?"첫 번째 조건에 맞춘 자동 조작을 두 비행에 똑같이 적용한 시범입니다. 내 기록에 남지 않아요.":"방금 비행의 조작을 같은 시각에 반복한 게임 결과예요.");
    set("fork-title",pair.first?pair.first.x.num+"번 나란히 보기":"나란히 재생");
    set("jump",calm?"체감 실험":"이틀 지도");
    const problem=difficulties(own)[0];
    el("list").innerHTML=milestones(own,sim,pair);
    set("hint",(problem?problem.num+"번 · "+correction(problem)+" ":"")+"고리를 선택하면 두 비행을 나란히 재생합니다. 해당 고리에 이르지 못했을 때는 —로 표시합니다.");
    const detail=calm?"무풍 가정에서는 관측 기온을 유지하고 바람을 없앴어요.":"두 날짜의 같은 지점·시각에서 관측한 기온과 풍향·풍속을 적용했어요.";
    set("explain",detail+(tracks.length===2?" 다른 날의 관측값이 빠져 있어 무풍 가정만 제공해요.":"")+" 전진 속도 차이는 집중 비행 전의 기본 속도 기준입니다.");
  }
  function open(all,current){
    tracks=all;own=tracks[0];
    const variants=tracks.slice(1);
    el("variants").innerHTML=variants.map(t=>'<button data-mode="'+t.id+'">'+(t.id==="still"?"바람을 멈추면":date(t.course)+"이었다면")+'</button>').join("");
    for(const [i,b] of Array.from(el("variants").children).entries())b.onclick=()=>render(variants[i]);
    el("more").open=false;
    render(current.id==="own"?variants[0]:current);
    dialog.showModal();dialog.scrollTop=0;
  }
  el("list").onclick=e=>{
    const b=e.target.closest("[data-gate]");
    if(!b)return;
    const i=Number(b.dataset.gate);
    const at=Math.min(own.gates[i]?.at??Infinity,sim.gates[i]?.at??Infinity);
    jumpTo(sim,Math.max(0,at-1.2),true);
  };
  el("fork").onclick=()=>jumpTo(sim,pair.first?.start||0,true);
  el("weather").onclick=()=>{
    const c=own.course,tail=c.id+"/"+(c.route.day==="now"?26:25)+"/"+c.hour;
    dialog.close();
    follow(sim.id==="still"?"#lab/"+tail+"/"+c.weather.air+"/0":"#replay/"+tail+"/0/50");
  };
  el("close").onclick=()=>dialog.close();
  return {open,close(){
    dialog.close();
    el("variants").replaceChildren();el("list").replaceChildren();
    tracks=null;own=null;sim=null;pair=null;
  }};
}
