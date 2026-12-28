import {panels} from "./cabinets.js?v=07e7ffb59325";
import {decode,dirs,light,makeState,tap,resume,saveRun,nextLamp,medal,readCode,codeFor} from "./circuit.js?v=262d32efd17b";
import {instrument} from "./signal.js?v=9f2c0c61f2be";
import {displayName,timeSpots} from "./logic.js?v=e10cedc3fe53";
import {esc,icon,tower} from "./design.js?v=9bf115e7c461";

const shifts=["첫 근무","나란히 도는 톱니","거꾸로 도는 톱니"];
const rules=[
 "조각을 누르면 오른쪽으로 한 칸 돌아갑니다.",
 "고리로 연결된 이웃은 함께 같은 방향으로 돕니다.",
 "고리로 연결된 두 칸 중 누른 쪽은 오른쪽, 짝은 왼쪽으로 돕니다."
];
const guide=[
 "의왕에서는 27일 저녁 소집해 자정을 넘겨 표결했습니다. 이 판은 보도된 첫 안건의 표결 시각을 따릅니다.",
 "강릉 체육관부터 세종대 운동장까지 같은 시각에 여덟 건이 공고됐습니다. 재석과 누적 참여는 따로 셉니다.",
 "충주 건국대 글로컬의 안내 장소는 노천극장에서 건국체육관 K7으로 바뀌었습니다.",
 "대구한의대는 회칙 개정에 따라 달라지는 두 기준을 제시했고, 삼육대는 기상 악화에 대비해 진행 절차를 조정했습니다.",
 "인천과 원주의 두 캠퍼스입니다. 경인교대의 대면·온라인 참석은 한 총회에 속합니다.",
 "KAIST에서는 일반 안건의 개회와 의결에 필요한 인원이 다릅니다. 공고에서 두 조건을 확인해 보세요.",
 "삼척·도계는 하나의 의견 수렴 절차, 춘천과 원주는 두 별도 회의입니다. 서경대의 18시는 입장 시작입니다.",
 "상명대 서울·천안은 서로 다른 소집 단위입니다. 경북대의 전자표결은 현장 참석을 전제로 합니다.",
 "부산과 충북에서 같은 시각을 공고했습니다. 소집 시각과 개회 시각이 다를 수 있습니다."
];
const marks=["미완료","힌트로 완성","스스로 완성","최소 회전"];
const grade=["","✓","✦","★"];
const two=n=>String(n).padStart(2,"0");
const position=(i,w)=>Math.floor(i/w)+1+"행 "+(i%w+1)+"열";
const portNames=m=>dirs.flatMap((d,i)=>m&d?[["위","오른쪽","아래","왼쪽"][i]]:[]).join("·");
const portPath=m=>dirs.flatMap((d,i)=>m&d?[["M50 50V0","M50 50H100","M50 50V100","M50 50H0"][i]]:[]).join("");
const face=(p,i)=>{
 const terminal=p.ends.indexOf(i),fixed=i===p.root||p.goal[i]===15;
 const cables=portPath(p.initial[i]);
 const symbol=i===p.root?tower:terminal>=0?two(terminal+1):fixed?"+":"";
 const j=p.linked[i],gear=j>i?(j===i+1?"right":"bottom"):"";
 return `<button class="plug${i===p.root?" origin":terminal>=0?" outlet":""}${fixed?" fixed":""}" data-plug="${i}" tabindex="-1">
 <span class="disc"></span>
 <span class="wire-cut"><svg class="cord" viewBox="0 0 100 100" aria-hidden="true">
  <path d="${cables}" class="socket"/><path d="${cables}" class="lead"/><path d="${cables}" class="trace"/>
 </svg></span>
 <span class="pin" aria-hidden="true">${symbol}</span>
 ${gear?`<i class="clutch ${gear}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 8h14M15 4l4 4-4 4M5 16h14${p.opposite?"M9 12l-4 4 4 4":"M15 12l4 4-4 4"}"/></svg></i>`:""}
 </button>`;
};
function clean(data){
 const get=(a,i,n)=>Array.isArray(a)&&Number.isSafeInteger(a[i])&&a[i]>=0&&a[i]<=n?a[i]:0;
 return {
  rank:panels.map((_,i)=>get(data?.rank,i,3)),best:panels.map((_,i)=>get(data?.best,i,999999)),
  runs:Object.fromEntries(panels.flatMap((v,i)=>{
    const p=decode(v,i),s=resume(p,data?.runs?.[i]);
    return (s.moves||s.hints)&&!light(p,s.tiles).done?[[i,saveRun(p,s)]]:[];
  })),
  last:Number.isInteger(data?.last)&&panels[data.last]?data.last:0
 };
}
export function connect(el,model,{storage,key,copy,close,jump,notify}){
 const slots=timeSpots(model.rows),sound=instrument();
 const $=q=>el.querySelector(q),all=q=>Array.from(el.querySelectorAll(q));
 const progress=clean(storage.get(key));
 const clear=new AbortController(),signal=clear.signal;
 let p,slot,s,stage,field,pins,rollers,leds,buttons,label="",hint=-1,on=-1,fault=false;
 const completed=()=>progress.rank.filter(Boolean).length;
 const deck=()=>Math.floor(stage/9);
 const title=()=>slot.at+(stage%9===0?"께 의왕 표결":" 일정");
 function cache(){
   if(s.moves||s.hints)progress.runs[stage]=saveRun(p,s);else delete progress.runs[stage];
   if(light(p,s.tiles).done)delete progress.runs[stage];
   progress.last=stage;
   if(!storage.set(key,progress)&&!fault){fault=true;notify("진행 상황이 이 창에서만 유지됩니다.");}
 }
 function next(){
  for(let k=1;k<28;k++){
    const i=(stage+k)%27;
    if(!progress.rank[i])return i;
  }
  return (stage+1)%27;
 }
 function startId(){
   if(progress.runs[progress.last]||!progress.rank[progress.last])return progress.last;
   const todo=progress.rank.indexOf(0);
   return todo<0?0:todo;
 }
 function menu(show){
   const m=$("#switch-roster");
   $("#sw-boards").setAttribute("aria-expanded",String(show));
   $("#sw-help").hidden=true;$("#sw-rule").setAttribute("aria-expanded","false");
   m.hidden=!show;
   if(!show)return;
   m.innerHTML=`<div class="sw-index"><h3>회선표</h3><span>${completed()} / 27 완료</span></div>
    ${shifts.map((name,k)=>`<div class="sw-shift"><h4>${k+1}부 · ${name}</h4>
      <div>${slots.map((r,i)=>{
       const id=9*k+i,rank=progress.rank[id],text=id%9===0?"의왕 표결":r.rows.length+"건";
       const note=(progress.runs[id]?"진행 중 · ":"")+marks[rank];
       return `<button data-board="${id}" title="${note}" ${id===stage?'aria-current="step"':""}>
        <span>${two(id+1)} <b data-rank="${rank}">${grade[rank]|| (progress.runs[id]?"진행":"")}</b></span><strong>${r.at}</strong><span class="sr"> ${text} · ${note}</span></button>`;
      }).join("")}</div></div>`).join("")}
    <div class="sw-caption"><span>✓ 힌트로 완성　✦ 스스로 완성　★ 최소 회전</span>
    <button data-sw="return">회선으로 돌아가기 ${icon("down",16)}</button></div>`;
   m.querySelector("[aria-current]").focus({preventScroll:true});
   jump("switch");
 }
 function focus(i,force=true){
   if(on!==-1)buttons[on].tabIndex=-1;
   on=i;buttons[i].tabIndex=0;
   if(force)buttons[i].focus({preventScroll:true});
 }
 function buttonLabel(i,lit){
   const j=p.linked[i],n=p.ends.indexOf(i),lock=i===p.root||p.goal[i]===15;
   const head=i===p.root?"시계탑":n>=0?two(n+1)+" "+displayName(slot.rows[n]):"선";
   return [(hint===i?"힌트 · ":"")+position(i,p.w),head,portNames(s.tiles[i]),lit?"불 켜짐":"불 꺼짐",
    lock?"고정":j<0?"오른쪽 회전":position(j,p.w)+(p.opposite?"과 반대 회전":"과 함께 회전")].join(", ");
 }
 function guideBar(msg){
   $("#sw-live").textContent=msg;
 }
 function complete(){
   const rank=medal(p,s);
   progress.rank[stage]=Math.max(rank,progress.rank[stage]);
   progress.best[stage]=Math.min(progress.best[stage]||Infinity,s.moves);
   const end=completed()===27,win=$("#sw-win");
   win.hidden=false;
   win.innerHTML=`<div class="sw-prize">
     <span data-rank="${rank}" aria-hidden="true">${grade[rank]}</span>
     <div><b>${end?"27판 모두 연결":marks[rank]}</b>
     <p>${s.moves}회 · 내 최단 ${progress.best[stage]}회 · ${completed()}/27 완료</p></div>
     <button data-sw="${end?"boards":"next"}">${end?"회선표":two(next()+1)+"판"} ${icon("arrow",16)}</button></div>`;
   const ids=slot.rows.slice(0,3).map(r=>r.id);
   $("#sw-reward").hidden=false;
   $("#sw-reward").innerHTML=`<a href="#paper/${ids.join(",")}">${icon("page",18)}${ids.length===1?"의왕 기록으로":ids.length+"건으로"} 1면 만들기 ${icon("arrow",15)}</a>`;
   guideBar("모두 연결했습니다. "+marks[rank]+" · "+s.moves+"회");
 }
 function paint(reason=""){
   const now=light(p,s.tiles),done=now.done;
   if(done)hint=-1;
   field.classList.toggle("complete",done);
   buttons.forEach((b,i)=>{
     const lit=now.lit.has(i);
     b.classList.toggle("live",lit);
     b.classList.toggle("tip",i===hint);
     b.setAttribute("aria-label",buttonLabel(i,lit));
     b.setAttribute("aria-disabled",String(done||i===p.root||p.goal[i]===15));
     rollers[i].style.transform="rotate("+s.angles[i]*90+"deg)";
     pins[i].style.setProperty("--hop",Math.max(0,now.distance[i]));
   });
   leds.forEach((b,i)=>{
     const lit=now.lit.has(p.ends[i]);
     b.classList.toggle("got",lit);
     b.querySelector(".sw-light").textContent=lit?"✓":"";
     b.querySelector(".sr").textContent=lit?"연결됨":"미연결";
   });
   $("#sw-live-count").textContent=now.ends.length+" / "+p.ends.length;
   $("#sw-tally").textContent=s.moves;
   $("#sw-base").textContent=p.par;
   $("#sw-undo").disabled=!s.undos||done;
   $("#sw-hint").disabled=done;
   $("#sw-restart").disabled=!s.moves&&!s.hints;
   $("#sw-controls").hidden=done;
   $("#sw-retry").hidden=!done;
   $("#sw-win").hidden=!done;
   $("#sw-reward").hidden=!done;
   if(done)complete();
   else{
     const description=hint>=0?position(hint,p.w)+"을 한 번 누르세요.":
      !s.moves?label:now.ends.length===p.ends.length?"빈 회선이 남았습니다. 모든 칸에 불을 켜세요.":
      "시계탑에서 불이 켜진 칸 "+now.lit.size+" / "+p.goal.length+" · 남은 학교 "+(p.ends.length-now.ends.length);
     guideBar((reason?reason+" · ":"")+description);
   }
   cache();
   return now;
 }
 function headers(){
   $("#sw-mute").setAttribute("aria-pressed",String(sound.on));
   $("#sw-mute").innerHTML=icon(sound.on?"sound":"mute",18)+"<span>소리</span>";
 }
 function stageMarkup(){
   const direction=deck()===2?"반대":"같은";
   return `<header class="sw-tools">
     <h3 id="sw-title" tabindex="-1">${tower} 시계탑 교환실</h3>
     <div>
     <button data-sw="boards" id="sw-boards" aria-expanded="false" aria-controls="switch-roster">${icon("list",17)}회선표</button>
     <button data-sw="help" id="sw-rule" aria-expanded="false" aria-controls="sw-help" aria-label="게임 방법">${icon("info",19)}<span>방법</span></button>
     <button data-sw="audio" id="sw-mute" aria-label="게임 소리"></button>
     <button data-sw="close" aria-label="교환실 접기">${icon("close",19)}</button></div>
   </header>
   <div id="switch-roster" hidden></div>
   <div id="sw-help" hidden>
    <div><b>1. 시계탑에서 출발</b><p>탑 표시가 불빛의 시작입니다. 번호가 적힌 전구는 그 시각의 학교를 가리킵니다. 탑과 + 표시는 고정입니다.</p></div>
    <div><b>2. 회선을 회전</b><p>선과 번호를 누르면 90도씩 돌아갑니다. ${deck()?"고리 양쪽의 두 칸은 "+direction+" 방향으로 돕니다.":"가장자리에는 선이 밖으로 나가지 않게 맞춰 보세요."} 모든 칸이 켜지면 완성입니다.</p></div>
    <div><b>3. 기록 확인</b><p>힌트 없이 최소 횟수로 풀면 별을 받습니다. 되돌리기는 횟수를 차감합니다. 키보드에서는 방향키로 이동하고 Enter로 돌립니다.</p></div>
    <button data-sw="return">게임으로 돌아가기 ${icon("down",16)}</button>
   </div>
   <div class="sw-scene">
    <div class="sw-box">
     <div class="sw-read">
      <div class="sw-time"><span>${two(stage+1)} / 27　${shifts[deck()]}</span><strong>${slot.at}${stage%9===0?"<em>께</em>":""}</strong></div>
      <div><span>연결</span><b id="sw-live-count"></b></div>
      <div><span>회전 / 최소</span><b><span id="sw-tally"></span> / <span id="sw-base"></span></b></div>
     </div>
     <div id="sw-field" role="group" aria-label="${p.h}행 ${p.w}열 회선판 · 방향키 이동, Enter 회전" style="--cols:${p.w};--rows:${p.h}">${p.goal.map((m,i)=>face(p,i)).join("")}</div>
     <p class="sw-live" id="sw-live" role="status" aria-atomic="true"></p>
     <div id="sw-controls">
      <button data-sw="undo" id="sw-undo">${icon("back",16)}되돌리기</button>
      <button data-sw="hint" id="sw-hint">${icon("eye",16)}힌트</button>
      <button data-sw="again" id="sw-restart">${icon("repeat",16)}처음부터</button>
     </div>
     <div id="sw-win" hidden></div>
    </div>
    <section class="sw-log" aria-labelledby="sw-label">
     <div class="sw-docket"><span>12월 28일</span><span>제 ${two(stage+1)} 호</span></div>
     <h4 id="sw-label">${title()}</h4>
     <p>${esc(guide[stage%9])}</p>
     <ul>${slot.rows.map((v,i)=>`<li><button data-action="open" data-id="${v.id}" aria-haspopup="dialog">
      <b>${two(i+1)}</b><span class="sw-light" aria-hidden="true"></span><span class="sr"></span>
      <span>${esc(displayName(v))}</span> ${icon("next",13)}</button></li>`).join("")}</ul>
     <div id="sw-reward" hidden></div>
     <div class="sw-caption"><p>불빛은 퍼즐의 연결 상태입니다. 학교 이름을 누르면 실제 기록이 열립니다.</p></div>
    </section>
   </div>
   <div class="sw-options">
     <button data-sw="share">${icon("link",15)}이 판 공유</button>
     <button data-sw="again" id="sw-retry" hidden>${icon("repeat",16)}다시 풀기</button>
     <span></span><button data-sw="prev" aria-label="이전 판" ${stage===0?"disabled":""}>${icon("prev",16)}이전</button>
     <button data-sw="skip" aria-label="다음 판" ${stage===26?"disabled":""}>다음${icon("next",16)}</button>
   </div>`;
 }
 function choose(i,select=false){
   stage=i;slot=slots[stage%9];p=decode(panels[stage],stage);
   on=-1;hint=-1;
   s=resume(p,progress.runs[stage]);
   label=stage===0?"선을 눌러 돌리세요. 탑에서 01번까지 불을 켜면 완성!":rules[deck()];
   const url="#"+codeFor(stage);
   if(location.hash!==url)history.replaceState(null,"",url);
   el.innerHTML=stageMarkup();
   field=$("#sw-field");buttons=all("[data-plug]");pins=all(".plug .pin");rollers=all(".plug .cord");leds=all(".sw-log [data-action=open]");
   headers();paint();
   focus(buttons.findIndex(e=>e.getAttribute("aria-disabled")==="false"),false);
   $("#sw-title").focus({preventScroll:true});
   if(select)menu(true);
   else jump("switch");
 }
 function change(i,undo=false,keyboard=false){
   const was=light(p,s.tiles);
   if(!tap(p,s,i,undo)){
     if(!was.done)guideBar("고정된 칸입니다. 이웃한 선이나 전구를 돌리세요.");
     return;
   }
   hint=-1;
   const now=paint(undo?"한 수 되돌림":"");
   sound.note(now.done?"finish":undo?"back":now.ends.length>was.ends.length?"lamp":"tick",now.ends.length);
   if(now.done){
     const ctl=$("#sw-win button");
     if(keyboard)ctl.focus({preventScroll:true});
     const r=ctl.getBoundingClientRect();
     if(r.bottom>window.innerHeight-8||r.top<5)ctl.scrollIntoView({block:"nearest"});
   }
 }
 function reset(){
   s=makeState(p);hint=-1;
   field.classList.add("still");
   paint("처음부터");
   focus(buttons.findIndex(e=>e.getAttribute("aria-disabled")==="false"),false);
   $("#sw-title").focus({preventScroll:true});jump("switch");
   requestAnimationFrame(()=>field.classList.remove("still"));
 }
 el.addEventListener("click",async e=>{
   const b=e.target.closest("button");
   if(!b)return;
   if(b.hasAttribute("data-plug")){
     const n=Number(b.dataset.plug);focus(n,false);change(n,false,e.detail===0);return;
   }
   if(b.hasAttribute("data-board")){choose(Number(b.dataset.board));return;}
   switch(b.dataset.sw){
    case "help":{
      const show=$("#sw-help").hidden;
      menu(false);$("#sw-rule").setAttribute("aria-expanded",String(show));$("#sw-help").hidden=!show;
      jump("switch");break;
    }
    case "return":menu(false);$("#sw-boards").focus({preventScroll:true});jump("switch");break;
    case "boards":menu($("#switch-roster").hidden);break;
    case "prev":choose(stage-1);break;
    case "skip":choose(stage+1);break;
    case "next":choose(next());break;
    case "undo":change(0,true);break;
    case "hint":{
     hint=nextLamp(p,s.tiles);if(hint<0)return;
     s.hints++;paint();focus(hint);sound.note("hint");break;
    }
    case "again":reset();break;
    case "audio":{
     b.disabled=true;const ok=await sound.toggle();b.disabled=false;
     if(signal.aborted)return;
     headers();if(ok==null)notify("이 브라우저에서 소리를 켤 수 없습니다.");
     break;
    }
    case "close":close();break;
    case "share":copy(model.edition.url+"#"+codeFor(stage));break;
   }
 },{signal});
 el.addEventListener("keydown",e=>{
   if(e.altKey||e.metaKey||e.ctrlKey)return;
   if(e.key==="Escape"&&(!$("#sw-help").hidden||!$("#switch-roster").hidden)){
     menu(false);$("#sw-boards").focus();return;
   }
   const b=e.target.closest("[data-plug]");
   if(!b)return;
   const k=e.key,i=Number(b.dataset.plug),last=buttons.length-1;
   let dest;
   if(k==="ArrowLeft")dest=i%p.w?i-1:i;
   else if(k==="ArrowRight")dest=i%p.w===p.w-1?i:i+1;
   else if(k==="ArrowUp")dest=i<p.w?i:i-p.w;
   else if(k==="ArrowDown")dest=i+p.w>last?i:i+p.w;
   else if(k==="Home")dest=0;
   else if(k==="End")dest=last;
   else return;
   e.preventDefault();focus(dest);
   const r=buttons[dest].getBoundingClientRect();
   if(r.top<0||r.bottom>innerHeight)buttons[dest].scrollIntoView({block:"nearest"});
 },{signal});
 document.addEventListener("visibilitychange",()=>{if(document.hidden)sound.quiet();},{signal});
 return {
   activate(code,showMenu){choose(readCode(code)??startId(),showMenu);},
   pause(){sound.close();},
   destroy(){clear.abort();sound.close();}
 };
}
