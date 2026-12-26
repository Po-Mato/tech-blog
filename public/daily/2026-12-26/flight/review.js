import {time,display,windName} from "../model.js";
import {limit} from "../paint.js";
import {icon} from "./panel.js?v=7";
import {analyze,latest,frameAt,notable,jump,difficulties,outcome} from "./review-data.js?v=7";
import {dual,paneMarkup} from "./review-panes.js?v=7";
import {analysisPanel,insights} from "./review-stats.js?v=7";

const el=id=>document.getElementById("v-"+id);
const set=(id,s)=>{if(el(id).textContent!==s)el(id).textContent=s};
const command=(id,label,code)=>'<button id="v-'+id+'" title="'+label+'" aria-label="'+label+'">'+icon(code)+'</button>';
function panel(){
  return [
    '<div class="v-tools">',
      '<button id="v-back">'+icon("left")+'<span id="v-return">결과</span></button>',
      '<strong id="v-title"></strong>',
      '<button id="v-stats" aria-haspopup="dialog">'+icon("compare")+'분석</button>',
      '<div class="v-bar"><div id="v-modes" role="group" aria-label="비행 조건"></div>',
        '<button id="v-double" aria-pressed="false">'+icon("split")+'<span id="v-layout">나란히</span></button></div>',
      '<p id="v-info"></p>',
    '</div>',
    paneMarkup(),
    '<div class="v-console">',
      '<div class="v-level">',
        '<span>'+icon("ring")+'<b id="v-progress"></b></span>',
        '<span>'+icon("heat")+'<b id="v-energy"></b></span>',
        '<span id="v-note"></span>',
      '</div>',
      '<div class="v-time">',
        '<div id="v-segments" aria-hidden="true"></div><i></i>',
        '<input id="v-position" type="range" min="0" max="10000" step="1" value="0" aria-label="비행 재생 위치">',
      '</div>',
      '<div class="v-player">',
        command("prev","이전 고리","before"),command("play","재생","play"),command("next","다음 고리","after"),
        '<output id="v-clock" aria-live="off"></output>',
        '<button id="v-try" hidden>직접 비행</button><button id="v-problem" title="놓친 고리나 충돌 직전으로 이동">놓친 곳</button>',
        '<button id="v-rate" title="재생 속도 변경" aria-description="재생 속도">1×</button>',
      '</div>',
    '</div>',analysisPanel()
  ].join("");
}
function clock(t){
  return Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0");
}
const effect=event=>event.type==="hit"?"충돌":event.type==="shield"?"보호":event.type==="miss"?"놓침":event.centered?"정중앙":"통과";

export function reviewRoom(root,{close,request,follow,reduced,launch,drill}){
  root.innerHTML=panel();
  let base,tracks,track,current,elapsed=0,playing=false,rate=0,problems=[],note=null;
  const screens=dual(root,request);
  const speeds=[1,2,.5];
  const stats=insights({el,follow,show:showMoment});
  const duration=()=>tracks[0].duration;
  const stopAt=()=>screens.open()?duration():Math.min(duration(),track.duration);
  function update(){
    current=frameAt(track,elapsed);
    set("progress",current.caught+" / "+track.course.rings.length);
    set("energy",Math.ceil(current.energy)+"%");
    const gate=latest(track,elapsed);
    let label=gate?gate.num+"번 "+(gate.heat?"주황 ":"")+"고리 · "+effect(gate):"첫 고리로 이동 중";
    if(elapsed>=stopAt()-.00001)label=current.status==="landed"?"도착":current.status==="cold"?"열 소진":"조작 기록 끝";
    else if(note&&elapsed>=note.elapsed-.65&&elapsed<=note.elapsed+.8)label=note.num+"번 고리 · "+effect(note);
    set("note",label);
    const ratio=elapsed/duration(),pos=Math.round(limit(ratio)*10000);
    el("position").value=pos;
    el("position").setAttribute("aria-valuetext",elapsed.toFixed(1)+"초 · "+label+" · 열 "+Math.ceil(current.energy)+"%");
    root.style.setProperty("--playhead",ratio*100+"%");
    set("clock",clock(elapsed)+" / "+clock(duration()));
    el("prev").disabled=elapsed<=.00001;
    el("next").disabled=elapsed>=stopAt()-.00001;
  }
  function play(value){
    if(value&&elapsed>=stopAt()-.001){elapsed=0;note=null;update()}
    playing=value;
    el("play").innerHTML=icon(playing?"pause":"play");
    el("play").title=playing?"잠시 멈춤":"재생";
    el("play").setAttribute("aria-label",el("play").title);
    request();
  }
  function seek(at,run=false,problem=null){
    note=problem;elapsed=limit(at,0,duration());
    update();play(run&&elapsed<stopAt()-.001);
  }
  function mode(next){
    track=next;
    problems=difficulties(track);
    root.dataset.condition=track.id;
    el("problem").hidden=!!base.demo||!problems.length;
    const {weather:w}=track.course;
    const weather=track.id==="still"?"무풍 0 m/s":windName(w.dir)+" "+display(w.speed," m/s");
    set("info",(track.id==="own"?"관측":"가정")+" · "+display(w.air,"°C")+" · "+weather);
    el("segments").innerHTML=track.gates.map(g=>{
      const hit=track.hazards.some(e=>e.num===g.num&&e.type==="hit");
      return '<span data-result="'+(hit?"hit":outcome(g))+'" style="left:'+(100*g.elapsed/duration()).toFixed(3)+'%"></span>';
    }).join("");
    for(const b of el("modes").children)b.setAttribute("aria-pressed",b.dataset.track===next.id);
    el("stats").title="관측 조건과 고리별 결과 비교";
  }
  function choose(t){
    if(t===track)return;
    mode(t);
    // The command clock remains fixed when switching dates, even after an early landing.
    seek(elapsed,playing);
  }
  function setPair(on){
    screens.toggle(on);
    el("double").setAttribute("aria-pressed",on);
    set("layout",on?"한 화면":"나란히");
  }
  function showMoment(t,at,compare=false){
    setPair(compare);
    mode(t);seek(at,!reduced.matches);
    el("play").focus({preventScroll:true});
  }
  function issue(){
    const list=problems.filter((x,i,a)=>!i||Math.abs(x.elapsed-a[i-1].elapsed)>.001);
    if(!list.length)return;
    const retry=note&&elapsed<note.elapsed+1.5?Math.max(elapsed,note.elapsed):elapsed;
    const g=list.find(e=>e.elapsed>retry+.035)||list[0];
    seek(Math.max(0,g.elapsed-1.1),!reduced.matches,g);
    set("note",g.num+"번 · "+effect(g)+" 직전");
  }
  function near(){
    const g=note?.num||current.next+1;
    return Math.min(g,base.course.rings.length);
  }
  function openStats(){
    const day=base.course.route.day==="now"?"26일":"25일";
    set("train",day+" "+base.course.station.name+" · "+near()+"번 고리 훈련하기");
    play(false);stats.open(tracks,track);
  }
  function key(event){
    if(!["Escape","KeyP","Space","ArrowLeft","ArrowRight","Home","End"].includes(event.code))return;
    if(event.code==="Space"&&event.target.closest("button"))return;
    event.preventDefault();if(event.repeat&&!event.code.startsWith("Arrow"))return;
    if(event.code==="Escape"){close();return}
    if(["KeyP","Space"].includes(event.code)){play(!playing);return}
    if(event.code==="Home"||event.code==="End"){seek(event.code==="Home"?0:duration());return}
    const step=event.code==="ArrowLeft"?-1:1;
    seek(event.shiftKey?jump(track,elapsed,step):elapsed+step*.5);
  }
  el("double").onclick=()=>{
    setPair(!screens.open());
    if(screens.open()&&track.id==="own")mode(tracks[1]);
    seek(elapsed,playing);
  };
  el("stats").onclick=openStats;
  el("train").onclick=()=>{const n=near();stats.close();drill(n)};
  el("try").onclick=launch;
  el("back").onclick=close;
  el("play").onclick=()=>play(!playing);
  el("rate").onclick=()=>{rate=(rate+1)%speeds.length;set("rate",speeds[rate]+"×")};
  el("position").onpointerdown=()=>play(false);
  el("position").oninput=()=>seek(+el("position").value/10000*duration());
  el("prev").onclick=()=>seek(jump(track,elapsed,-1));
  el("next").onclick=()=>seek(jump(track,elapsed,1));
  el("problem").onclick=issue;
  return {
    prepare(run,frames){
      if(base===run){mode(tracks[0]);elapsed=0;return}
      tracks=analyze(run,frames);
      base=run;elapsed=0;
      const {station,hour}=run.course;
      set("title",station.name+" · "+time(hour)+(run.practice?" 연습":run.demo?" 시범":""));
      set("return",run.demo?"선택":"결과");el("try").hidden=!run.demo;
      el("modes").innerHTML=tracks.map(t=>'<button data-track="'+t.id+'">'+t.title+'</button>').join("");
      for(const [i,b] of Array.from(el("modes").children).entries())b.onclick=()=>choose(tracks[i]);
      mode(tracks[0]);
    },
    enter(analysis){
      if(base.demo){setPair(true);mode(tracks[1])}
      const at=base.demo?(reduced.matches?duration()*.42:0):analysis?0:elapsed>=stopAt()-.001?0:elapsed;
      seek(at,!analysis&&!reduced.matches);
      el("play").focus({preventScroll:true});
      if(analysis)openStats();
    },
    // The comparison physically re-parents the render canvases. Return
    // them to the flight stage while a drill is active, without losing time.
    suspend(){
      const paired=screens.open();
      play(false);setPair(false);
      return paired;
    },
    restore(paired){setPair(paired);update();request()},
    leave(){play(false);setPair(false)},
    clear(){
      play(false);setPair(false);stats.close();
      base=null;tracks=null;current=null;problems=[];note=null;track=null;elapsed=0;
      el("modes").replaceChildren();
    },
    tick(seconds){
      elapsed=Math.min(stopAt(),elapsed+seconds*speeds[rate]);
      update();
      if(elapsed>=stopAt())play(false);
    },
    split:()=>screens.split(tracks[0],track,elapsed,current),
    playing:()=>playing,frame:()=>current,events:()=>notable(track,elapsed),
    pause:()=>play(false),key
  };
}
