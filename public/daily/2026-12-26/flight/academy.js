import {time,dayTitle,display,windName} from "../model.js";
import {draw,limit} from "../paint.js";
import {icon} from "./panel.js?v=7";
import {speeds,windowOf,focusGate,correction} from "./lesson.js";
import {position} from "./course.js";

const $=id=>document.getElementById("a-"+id);
const set=(id,value)=>{if($(id).textContent!==String(value))$(id).textContent=value};
const pressed=(el,on)=>el.setAttribute("aria-pressed",String(on));
const digits=n=>String(n).padStart(2,"0");
const status=e=>!e?"":e.type==="miss"?"놓침":e.centered?"정중앙":"통과";
const blue="#78f3fa",orange="#ffb551",pink="#ff998b",mint="#6ff3c3";
const weather=c=>display(c.weather.air,"°C")+" · "+windName(c.weather.dir)+" "+display(c.weather.speed,"m/s");
function panel(){
  return [
    '<div class="a-box">',
      '<div class="a-head">',
        '<button id="a-back">'+icon("left")+'<span id="a-back-label">돌아가기</span></button>',
        '<h3 id="a-title" tabindex="-1">구간 훈련</h3>',
        '<button id="a-link">'+icon("share")+' 구간 링크</button>',
      '</div>',
      '<div id="a-share" role="status"></div><input id="a-manual" type="text" aria-label="복사할 구간 주소" readonly hidden>',
      '<div class="a-intro"><div><h4 id="a-local"></h4><p id="a-reading"></p></div><span id="a-scope"></span></div>',
      '<div class="a-range">',
        '<button id="a-prev" aria-label="앞 다섯 개">'+icon("left")+'</button>',
        '<div class="a-rail"><div id="a-strip" aria-hidden="true"></div>',
          '<input type="range" id="a-index" min="1" max="42" aria-label="훈련할 고리 번호"></div>',
        '<button id="a-next" aria-label="뒤 다섯 개">'+icon("right")+'</button>',
      '</div>',
      '<p id="a-result" role="status"></p>',
      '<div class="a-cells" id="a-cells" role="group" aria-label="비행 경로와 고리별 통과 위치">',
        ...Array.from({length:5},(_,i)=>'<button data-gate="'+i+'"><b></b><canvas width="300" height="300" aria-hidden="true"></canvas><span></span></button>'),
      '</div>',
      '<div class="a-tip" aria-live="polite" aria-atomic="true">',
        '<div><strong id="a-focus"></strong><button id="a-suggest" hidden></button></div>',
        '<p id="a-advice"></p>',
      '</div>',
      '<div class="a-actions">',
        '<div class="a-speeds" role="group" aria-label="훈련 속도">',
        ...speeds.map(speed=>'<button data-speed="'+speed+'">'+speed+'×</button>'),
        '</div>',
        '<button class="f-go" id="a-start">'+icon("plane")+' <span id="a-start-label">훈련 시작</span></button>',
      '</div>',
      '<p id="a-rules">실전과 같은 고리와 바람으로 훈련해요. 열과 집중은 가득 채워 시작하며, 훈련 기록은 저장하지 않아요.</p>',
      '<button id="a-full">처음부터 실전 비행 '+icon("right")+'</button>',
    '</div>'
  ].join("");
}
function picture(canvas,c,g,chosen,shot){
  const d=draw(canvas.getContext("2d")),{ellipse,line,box}=d;
  d.c.save();d.c.scale(2,2);
  const base=chosen?"#183e50":"#0a223b",hue=g.heat?orange:blue;
  box(0,0,150,150,base);
  const axis="#a2def531";
  for(const i of [25,50,75,100,125]){
    line(axis,1,6,i,144,i);line(axis,1,i,6,i,144);
  }
  line("#b9e1f84f",1,75,4,75,146);line("#b9e1f84f",1,4,75,146,75);
  const k=55;
  function loc(o){
    const [x,y]=position(o,g.at/c.velocity);
    return [75+x*k,75-y*k];
  }
  for(const hazard of c.hazards.filter(h=>h.num===g.num)){
    const [x,y]=loc(hazard);
    ellipse(x,y,hazard.rx*k,hazard.ry*k,"#a2394561",0,"#e48c89",2);
    line(pink,2.8,x-4,y-4,x+4,y+4);line(pink,2.8,x-4,y+4,x+4,y-4);
  }
  const [x,y]=loc(g);
  ellipse(x,y,g.rx*k,g.ry*k,hue+"21",0,hue,5);
  ellipse(x,y,g.rx*k*.385,g.ry*k*.385,hue);
  if(shot){
    const px=limit(x+shot.u*g.rx*k,6,144),py=limit(y-shot.v*g.ry*k,6,144);
    if(!shot.centered)line("#fff4c5",3,x,y,px,py);
    ellipse(px,py,8,8,shot.type==="miss"?pink:mint,0,"#001829",3);
    ellipse(px,py,2.8,2.8,"#082135");
  }
  d.c.restore();
}
function goalText(c,g,hits){
  const at=g.at/c.velocity;
  const [x,y]=position(g,at);
  const vertical=Math.abs(y)<.31?"":y>0?"위":"아래";
  const side=Math.abs(x)<.31?"":x>0?"오른쪽":"왼쪽";
  const pos=[side,vertical].filter(Boolean).join(" ")||"가운데";
  const shift=g.swing?g.vertical?"위아래":"좌우":"";
  const hit=hits.some(e=>e.num===g.num&&e.type==="hit");
  const hazard=c.hazards.some(h=>h.num===g.num);
  const warning=hit?"충돌한 구간이에요. 번개 버튼으로 한 번 막을 수 있어요.":hazard?"붉은 소용돌이를 피하세요.":
    g.heat?"주황 고리로 열을 채우세요.":"고리 가운데를 노려 보세요.";
  return {pos,sentence:(shift?shift+"로 움직여요. ":"")+warning};
}
function coach(c,g,last,history,contact){
  const offset=correction(last),aim=goalText(c,g,contact);
  const hit=contact.some(e=>e.type==="hit"&&e.num===g.num);
  const where=g.num+"번 · ";
  if(!last)return [where+aim.pos+" 조준",aim.sentence];
  if(last.centered)return [where+"정중앙 통과",g.num===c.rings.length?"마지막 고리까지 중심을 맞혔어요.":"이 위치를 기억하고 다음 고리로 시선을 옮겨 보세요."];
  const {direction}=offset;
  const suffix=direction.endsWith("쪽")?"으로":"로";
  const nudge=direction+suffix+" "+(last.type==="gate"?"조금 더 ":"")+"움직여 보세요.";
  const old=correction(history);
  const change=old&&offset.offset!==old.offset?(old.offset>offset.offset?"전보다 중심에 가까워졌어요.":"직전 시도보다 중심에서 멀어졌어요."):"";
  return [where+status(last)+(hit?" · 충돌":""),nudge+" "+(hit?"집중을 켜면 충돌을 한 번 막아요.":change||"작은 점은 지나갈 때의 기체 위치예요.")];
}
export function academy(root,{back,launch,full,change,link}){
  root.innerHTML=panel();
  const cells=[...$("cells").children],buttons=[...root.querySelectorAll("[data-speed]")];
  let c,num,speed,current,contacts,previous,focus,suggest,attempts;
  const settings=()=>({num,speed});
  function showNotes(){
    const shot=current.get(focus);
    const [title,detail]=coach(c,c.rings[focus-1],shot,previous.get(focus),contacts);
    set("focus",title);set("advice",detail);
    const needs=Boolean(suggest&&focus!==suggest);
    $("suggest").hidden=!needs;
    if(needs)set("suggest",suggest+"번 연습");
    for(const b of cells)pressed(b,+b.dataset.num===focus);
  }
  function refresh(save=true){
    const {first,last,target}=windowOf(c,num),count=c.rings.length;
    num=target;focus=target;
    set("local",c.station.name+" · "+dayTitle(c.route.day)+" "+time(c.hour));
    set("reading",weather(c));
    set("scope",first+"–"+last+"번 / 총 "+count+"개");
    $("index").max=count;$("index").value=num;
    $("index").setAttribute("aria-valuetext",num+"번 고리 중심, "+first+"번부터 "+last+"번까지 훈련");
    $("prev").disabled=first===1;$("next").disabled=last===count;
    $("strip").innerHTML=c.rings.map(g=>{
      const result=current.get(g.num),mark=result?(result.type==="miss"?"miss":result.centered?"center":"ok"):"none";
      return '<i class="'+mark+(g.num>=first&&g.num<=last?' selected':'')+'"></i>';
    }).join("");
    let any=false;
    for(const [i,b] of cells.entries()){
      const g=c.rings[first-1+i],shot=current.get(g.num);
      const selected=focus===g.num;
      const {pos}=goalText(c,g,contacts);
      any=any||!!shot;
      b.dataset.num=g.num;
      b.dataset.mark=!shot?"plan":shot.type==="miss"?"miss":shot.centered?"center":"ok";
      b.querySelector("b").textContent=digits(g.num);
      b.querySelector("span").textContent=shot?status(shot):g.heat?"열 고리":g.swing?"이동":"관측";
      b.setAttribute("aria-description",g.num+"번 "+(g.heat?"주황 열":"하늘색 관측")+" 고리, "+pos);
      pressed(b,selected);
      picture(b.querySelector("canvas"),c,g,selected,shot);
    }
    set("title",attempts?"훈련 결과":"구간 훈련");
    set("start-label",attempts&&any?"다시 훈련":"훈련 시작");
    for(const b of buttons)pressed(b,Number(b.dataset.speed)===speed);
    showNotes();
    set("share","");$("manual").hidden=true;
    if(save)change();
  }
  function select(n){num=n;refresh()}
  $("prev").onclick=()=>select(Math.max(3,windowOf(c,num).first-3));
  $("next").onclick=()=>select(Math.min(c.rings.length-2,windowOf(c,num).last+3));
  $("index").oninput=()=>select(+$("index").value);
  for(const b of buttons)b.onclick=()=>{
    speed=+b.dataset.speed;refresh();
  };
  for(const b of cells)b.onclick=()=>{
    focus=+b.dataset.num;showNotes();
    for(const cell of cells){
      const n=+cell.dataset.num;
      picture(cell.querySelector("canvas"),c,c.rings[n-1],n===focus,current.get(n));
    }
  };
  $("suggest").onclick=()=>{select(suggest);$("index").focus({preventScroll:true})};
  $("back").onclick=back;
  $("start").onclick=launch;
  $("full").onclick=full;
  $("link").onclick=async()=>{
    const url=link();
    try{
      await navigator.clipboard.writeText(url);
      if(!root.hidden&&link()===url)set("share","이 구간의 지점과 속도를 담은 링크를 복사했어요.");
    }catch{
      if(root.hidden||link()!==url)return;
      $("manual").hidden=false;$("manual").value=url;$("manual").focus();$("manual").select();
    }
  };
  return {
    settings,
    open(course,events,origin,options){
      c=course;
      speed=options?.speed??.75;
      const reference=focusGate(events,c.rings.length);
      num=options?.num??reference;
      suggest=events.some(e=>e.type==="miss"||e.type==="hit"||e.type==="gate"&&!e.centered)?reference:0;
      current=new Map(events.filter(e=>e.type==="gate"||e.type==="miss").map(e=>[e.num,e]));
      contacts=events.filter(e=>e.type==="hit"||e.type==="shield");
      previous=new Map();attempts=0;
      set("back-label",origin==="end"?"결과":origin==="review"?"다시 보기":"임무 선택");
      set("result","");
      refresh();root.scrollTop=0;$("title").focus({preventScroll:true});
    },
    done(r){
      const {crossings,contacts:hits,first,last}=r.drill;
      attempts++;
      previous=new Map(current);
      contacts=contacts.filter(e=>e.num<first||e.num>last).concat(hits);
      for(let i=first;i<=last;i++)current.delete(i);
      for(const e of crossings)current.set(e.num,e);
      const outcomes=[...crossings,...hits];
      const problem=outcomes.some(e=>e.type==="miss"||e.type==="hit"||e.type==="gate"&&!e.centered);
      suggest=problem?focusGate(outcomes,c.rings.length):0;
      refresh();
      set("result","최근 "+first+"–"+last+"번  ·  통과 "+r.caught+"/5  ·  정중앙 "+r.center+"  ·  충돌 "+r.hits);
      if(suggest)cells.find(cell=>+cell.dataset.num===suggest)?.click();
      root.scrollTop=0;
      $("title").focus({preventScroll:true});
    }
  };
}
