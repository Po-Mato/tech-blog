import {traceLaunch} from "./samples.js?v=0a6f8d84422f";
import {mapFrame,regionFor} from "./timeatlas.js?v=64ceb490a0d8";
import {motionSection} from "./motions.js?v=a2149358759d";
import {highlights} from "./changes.js?v=e756efce4ee9";
import {logSection,confirmed} from "./newslog.js?v=8462c9fb64fa";
import {decision,mainEvent,groupLabels,displayName,stageTitle,stamp,sig,nm,quorum,countLabel} from "./logic.js?v=95768e3d3efb";
import {icon,esc,sourceList,evidence,narrative} from "./design.js?v=e67d708053a9";
import {bandNames,bands,compileTape,snapshot,tapeTitle,focusTape,replayChoices,eventStamp,latestNotes} from "./history.js?v=055bc6d29820";

export function stageLinks(counts){
 const tally={...counts,call:counts.pending+counts.later};
 const keys=["decided","opened","seen","call","other"];
 const dots=keys.map(k=>`<i class="pie-${k}"></i>`.repeat(tally[k])).join("");
 const links=keys.map(k=>{
  const label=groupLabels[k];
  const inner=`<b class="pie-${k}">${tally[k]}</b><span>${label}</span>`;
  return tally[k]?`<a data-href="#map?type=stage-${k}">${inner}<span class="sr js"> · 28일 소집 ${tally[k]}건 지도에서 보기</span></a>`:`<span class="zero">${inner}</span>`;
 }).join("");
 return `<div class="stage-strip" role="group" aria-label="28일 소집 단계별 지도">
 <div class="stage-marks" aria-hidden="true">${dots}</div>
 <div class="stage-groups">${links}</div></div>`;
}

// Each page shows one record per call. A separate mandate never replaces
// the verdict on the principal question in the front-page results.
export function headlines(rows,saved=new Set()){
 const recents=latestNotes(rows).filter(({e})=>!e.superseded);
 const once=list=>{
   const seen=new Set();
   return list.filter(({row})=>{
     if(seen.has(row.id))return false;
     seen.add(row.id);return true;
   });
 };
 const recent=once(recents.filter(({row,e})=>row.day===28&&e.stage!=="note"));
 const decisions=once(recents.filter(({row,e})=>row.day===28&&e.stage!=="follow"&&decision(e)));
 const mine=once(recents.filter(({row,e})=>saved.has(row.id)&&e.stage!=="note"));
 for(const row of rows)if(saved.has(row.id)&&!mine.some(v=>v.row.id===row.id))mine.push({row,e:mainEvent(row)});
 return {decisions,recent,mine};
}
const headings={decisions:"주요 표결",recent:"최근 경과",mine:"저장한 곳"};
const size=4;
function articles(list,offset){
 return list.slice(offset,offset+size).map(({row:v,e})=>{
   const time=e?eventStamp(e):"12."+v.day+" "+v.time+" · "+(v.label||"소집");
   const title=e?stageTitle(e):"공고만 확인";
   const number=e?.vote?" · 투표 "+nm(e.vote.total)+"표":e?.attendance!=null?" · "+countLabel(e):"";
   return `<a href="#row-${v.id}" data-action="open" data-id="${v.id}">
    <span class="press-stamp">${esc(time)}</span>
    <strong>${esc(displayName(v))} ${icon("arrow",14)}</strong>
    <span>${esc(title+number)}</span></a>`;
 }).join("");
}
function frontStrip(rows){
 const groups=headlines(rows);
 const initial=groups.decisions.length?"decisions":"recent";
 if(!groups[initial].length)return "";
 const choices=Object.entries(headings).map(([k,title])=>`<button data-digest="${k}" aria-pressed="${k===initial}" aria-controls="front-items"${groups[k].length?"":" hidden"}>${title}${k==="mine"?' <b id="front-count">0</b>':""}</button>`).join("");
 return `<div class="front-strip" data-initial="${initial}">
 <div class="front-bar">
 <h3>${headings[initial]}</h3>
 <div role="group" class="front-options js" aria-label="첫 화면 기록 선택">${choices}</div>
 <div class="front-pages js" hidden><button id="front-prev" aria-controls="front-items" aria-label="앞쪽 학교 보기">${icon("prev",15)}</button>
 <span aria-hidden="true"></span><button id="front-next" aria-controls="front-items" aria-label="다음 학교 보기">${icon("next",15)}</button></div>
 </div>
 <span class="sr" id="front-status" role="status"></span>
 <div class="latest" id="front-items" role="group" aria-label="${headings[initial]}">${articles(groups[initial],0)}</div>
 </div>`;
}
export function wireHeadlines(rows,saved){
 const el=document.querySelector(".front-strip");
 if(!el)return ()=>{};
 const controls=[...el.querySelectorAll("[data-digest]")];
 const list=el.querySelector(".latest"),pages=el.querySelector(".front-pages");
 let active=el.dataset.initial,page=0,groups,stamp;
 function show(){
   const items=groups[active];
   const n=Math.ceil(items.length/size);
   page=(page+n)%n;
   for(const button of controls){
     button.hidden=!groups[button.dataset.digest].length;
     button.setAttribute("aria-pressed",button.dataset.digest===active);
   }
   el.querySelector("#front-count").textContent=groups.mine.length;
   pages.hidden=n<2;
   pages.querySelector("span").textContent=(page+1)+" / "+n;
   list.setAttribute("aria-label",headings[active]);
   const start=page*size,end=Math.min(start+size,items.length);
   list.innerHTML=articles(items,start);
   el.querySelector("#front-status").textContent=headings[active]+" "+items.length+"곳 중 "+(start+1)+"~"+end+"번째";
 }
 for(const button of controls)button.onclick=()=>{active=button.dataset.digest;page=0;show();};
 el.querySelector("#front-prev").onclick=()=>{page--;show();};
 el.querySelector("#front-next").onclick=()=>{page++;show();};
 return ()=>{
   const key=[...saved].join(",");
   if(stamp===key)return;
   const refresh=stamp==null||active==="mine";
   groups=headlines(rows,saved);stamp=key;
   if(!groups[active].length){active=el.dataset.initial;page=0;}
   if(refresh)show();
   else{
     el.querySelector('[data-digest="mine"]').hidden=!groups.mine.length;
     el.querySelector("#front-count").textContent=groups.mine.length;
   }
 };
}

export function otherConclusions(day){
 const items=day.filter(v=>v.band==="other");
 if(!items.length)return "";
 return `<div class="other-ends" role="group" aria-label="그 외 결론의 학교별 기록">${items.map(v=>
  `<a href="#row-${v.id}" data-action="open" data-id="${v.id}"><b>${stageTitle(mainEvent(v))}</b>${esc(displayName(v))}${icon("arrow",14)}</a>`
 ).join("")}</div>`;
}

// This summary is served in the first HTML. It is usable without JS.
export function newsroom({edition,rows,sources,changes},nightBook=""){
 const frames=compileTape(rows,edition.asOf);
 const {day,counts}=snapshot(rows,frames.at(-1));
 const done=counts.decided+counts.other;
 const night=confirmed(rows).filter(v=>v.events.some(e=>e.date.startsWith("29 "))).length;
 const digest=`28일 공고 ${day.length}건 중 경과 확인 ${done+counts.seen+counts.opened}건`;
 return `<section class="newsroom" id="report" aria-labelledby="reportTitle">
 <div class="lead-rule"><div><span class="ink-label">12월 28일</span><h2 id="reportTitle">대법원장 탄핵소추와 대학가</h2></div>
 <span class="edition-box"><time datetime="${edition.asOf}">${stamp(edition.asOf)} KST<span class="sr"> 확인 기준</span></time>
 <button class="js" id="edition-check" aria-controls="edition-reply">${icon("repeat",14)}새 판 확인</button></span></div>
 <div class="edition-reply js" id="edition-reply"><span role="status"></span><div class="edition-options"><a id="edition-open" hidden>새 판 열기 →</a><a id="edition-diff" hidden>달라진 기록만 보기</a></div></div>
 <div class="bulletin">
 <div><p>${digest}</p><p class="bulletin-caption">전날 소집된 한국교통대 의왕의 자정 이후 표결은 별도입니다.</p><div class="log-shortcuts">${highlights(changes)}${night?`<button id="night-shortcut" class="js" aria-controls="ledger">29일 0시 이후 ${night}곳의 기록 ${icon("next",14)}</button>`:""}</div></div>
 <div class="log-switch js"><button id="show-log" aria-controls="ledger" aria-expanded="false">${icon("list",17)}<span>경과·결과 보기</span>${icon("down",15)}</button>
 <button id="show-tape" aria-controls="reel" aria-expanded="false">${icon("repeat",17)}<span>시간순 다시 보기</span>${icon("down",15)}</button></div>
 </div>
 ${stageLinks(counts)}
 ${otherConclusions(day)}
 ${frontStrip(rows)}
 ${nightBook}
 <div class="report-extras js"><a class="js" id="show-sheet" aria-controls="sheet" aria-expanded="false" href="#sheet">${icon("page",19)}<b>전국 총회 기록표</b><span>41건을 한 장에 · PNG / A4</span>${icon("next",16)}</a>
 ${traceLaunch(rows)}<a class="pano-link" id="open-panorama" href="#panorama" aria-haspopup="dialog">${icon("map",18)}<b>두 시각 지도</b><span>41건 비교</span>${icon("next",16)}</a></div>
 ${motionSection({edition,rows,sources})}
 ${logSection(edition,changes,rows)}
 <div class="reel js" id="reel" hidden>
 <div class="deck-head"><h3>그날의 기록</h3><button id="reel-link">${icon("link",16)}장면 링크</button></div>
 <p class="reel-note">기준 시각이 없는 자료에는 보도·게시 또는 화면을 확인한 시각을 적었습니다. 나중에 확인한 기록이 앞에 올 수 있습니다.</p>
 <div class="frame-settings"><div class="jump-line reel-filter"><label for="reel-scope">재생 범위</label>
 <select id="reel-scope"><option value="">전국 · 모든 기록</option>
 <option value="milestones">정족수 충족·개회·정회·결과</option>
 <option value="calls">소집·입장 시각만</option>
 <optgroup label="학교별로 보기">${replayChoices(frames,rows).map(v=>`<option value="${v.id}">${esc(v.label)}만 보기</option>`).join("")}</optgroup></select></div>
 <div class="frame-formats" role="group" aria-label="재생 화면"><button id="frame-grid" aria-pressed="true" aria-controls="school-stamps">${icon("list",15)}학교별</button><button id="frame-map" aria-pressed="false" aria-controls="time-map">${icon("map",15)}시각별 지도</button></div></div>
 <div class="tape-controls">
 <span id="pinned-at" class="mono"></span>
 <button id="run-tape" aria-pressed="false">${icon("play",16)}재생</button>
 <button id="step-back" aria-label="이전 기록">${icon("prev",20)}</button>
 <div class="track"><input id="shuttle" type="range" min="0" max="${frames.length-1}" step="1" value="${frames.length-1}" aria-label="시간순 기록 위치"></div>
 <button id="step-on" aria-label="다음 기록">${icon("next",20)}</button>
 <button id="to-end">최신</button>
 </div>
 <div class="jump-line"><label for="choose-frame">기록 선택</label>
 <select id="choose-frame">${frames.map((f,n)=>`<option value="${n}">${sig(f.date)} · ${esc(tapeTitle(f,rows))}</option>`).join("")}</select></div>
 <div class="film"><div class="feature-story">
 <div id="reel-now" role="status" aria-atomic="true"></div>
 <section id="district" tabindex="-1" aria-label="이 시각까지의 선택 지역 기록" hidden></section><div id="scene-cards"></div></div>
 <section class="proof-sheet" tabindex="-1" aria-label="선택 시각까지의 학교별 확인 단계">
 <div class="plate-head"><b>28일 공고 ${day.length}건</b><span>전국 기준 · 전날 소집한 의왕 제외</span></div>
 <div class="ink-bands" aria-hidden="true"></div>
 <div class="tape-count"></div>
 <div id="school-stamps"><p class="tile-caption">칸을 누르면 해당 학교의 모든 기록이 열립니다.</p>
 <div class="stamps"></div></div>
 <div id="time-map" hidden><div class="map-frame"></div><p class="tile-caption">숫자는 지역별 소집 건수입니다. 지역을 누르면 선택한 시각까지의 기록을 볼 수 있습니다.</p></div>
 </section></div>
 <details class="read-key"><summary>시간과 분류를 읽는 법 ${icon("down",15)}</summary>
 <p>공고 시각은 소집 또는 입장 안내입니다. 현장 확인은 입장·자유발언·성원 점검 등을, 개회·심의는 개회·안건 논의·투표·정회를 뜻합니다. 마지막 확인 단계이며 현재도 회의가 계속된다는 뜻은 아닙니다.</p>
 <p>가결·부결은 학교별 해당 안건의 의결입니다. 그 외 결론에는 미개회, 연기, 취소, 의견 수렴과 의결 없이 종료한 경우를 포함합니다. 결론이 확인되지 않으면 무산으로 세지 않습니다.</p>
 <p>시각을 알 수 없는 기록은 마지막 확인 판에만 넣습니다. ‘께’는 전후 수 분 차이가 날 수 있습니다. 해설의 학교 이름을 누르면 선택 시각 이후의 기록도 볼 수 있습니다.</p></details>
 <div class="reel-lower"><button id="shut-tape">기록 접기 ${icon("top",15)}</button></div>
 </div>
 </section>`;
}
function nameLink(v){
 return `<button class="who" data-action="open" data-id="${v.id}">${esc(displayName(v))} ${icon("arrow",15)}</button>`;
}
function itemStory(v,e,sources){
 return `<div class="what"><div>${nameLink(v)}<span>${stageTitle(e)}</span></div>
 <p class="item-date">${eventStamp(e)}${e.agenda?" · "+esc(e.agenda):""}</p>
 <p>${narrative(e.body)}</p>${evidence(v,e)}${sourceList(e.refs,sources,e)}</div>`;
}
function focusStories(frame,model,state){
 const {sources,rows}=model;
 const parts=frame.events.map(({id,n})=>{
  const v=rows.find(r=>r.id===id);
  return itemStory(v,v.events[n],sources);
 });
 if(frame.calls.length){
  parts.push(`<p class="time-disclaimer">공고가 가리킨 시각입니다. 개회는 별도 근거가 있어야 표시합니다.</p>
  <div class="headline-list">${frame.calls.map(({id})=>{
   const v=rows.find(r=>r.id===id);
   return `<div>${nameLink(v)}<small>${v.label||"개회 기준 "+esc(quorum(v))}</small></div>`;
  }).join("")}</div>`);
 }
 if(frame.final&&!frame.scope){
  const today=state.counts;
  if(!parts.length)parts.push(`<p class="time-disclaimer">28일 공고 중 ${today.decided}건에서 가결·부결을 확인했습니다. 학생총회별 안건과 표결 기준이 달라 수치를 합치지 않습니다.</p>`);
  const close=latestNotes(rows).filter(({e})=>e.date.length===2);
  if(!parts.length||!frame.items.length){
   const recent=latestNotes(rows).find(({e})=>e.date.length>2&&e.stage!=="note");
   if(recent)parts.push(itemStory(recent.row,recent.e,sources));
  }
  for(const {row,e} of close)parts.push(itemStory(row,e,sources));
 }
 return parts.join("");
}
function frameKey(frame){return frame.final&&!frame.scope?"latest":frame.date.replace(" ","-");}
export function wireTape(model,{jump,copy,interrupt}){
 for(const a of document.querySelectorAll(".stage-groups a[data-href]"))a.href=a.dataset.href;
 const $=q=>document.querySelector(q);
 const toggle=$("#show-tape"),reel=$("#reel"),play=$("#run-tape"),slider=$("#shuttle");
 const all=compileTape(model.rows,model.edition.asOf),scope=$("#reel-scope");
 let frames=all,end=frames.length-1,pos=end,interval=0;
 let mapped=false,region="";
 const grid=$("#school-stamps"),map=$("#time-map"),report=$("#district");
 function route(){
   const params=new URLSearchParams();
   if(scope.value)params.set("scope",scope.value);
   if(mapped){
     params.set("view","map");
     if(region)params.set("place",region);
   }
   return "#replay/"+frameKey(frames[pos])+(params.size?"?"+params:"");
 }
 function choose(value){
  scope.value=value||"";
  frames=focusTape(all,model.rows,scope.value);
  if(!frames.length){scope.value="";frames=all;}
  end=frames.length-1;slider.max=String(end);
  $("#choose-frame").innerHTML=frames.map((f,n)=>`<option value="${n}">${sig(f.date)} · ${esc(tapeTitle(f,model.rows))}</option>`).join("");
  play.disabled=frames.length<2;
 }
 const prevent=()=>{
   if(!interval)return;
   clearInterval(interval);interval=0;
   play.setAttribute("aria-pressed","false");play.innerHTML=icon("play",16)+"재생";
   $("#reel-now").setAttribute("aria-live","polite");
 };
 function render(index){
   pos=Math.min(end,Math.max(index,0));
   const f=frames[pos],state=snapshot(model.rows,f),title=esc(tapeTitle(f,model.rows));
   slider.value=String(pos);$("#choose-frame").value=String(pos);
   slider.setAttribute("aria-valuetext",sig(f.date)+" · "+title);
   $("#step-back").disabled=pos===0;
   $("#step-on").disabled=pos===end;
   $("#to-end").disabled=pos===end;
   $("#reel-now").innerHTML=`<div class="press-time mono">${sig(f.date)}<small>${pos+1} / ${frames.length}</small></div><h4>${title}</h4>`;
   $("#scene-cards").innerHTML=focusStories(f,model,state);
   const totals=state.counts;
   $(".ink-bands").innerHTML=bands.map(b=>`<i class="ink-${b}" style="flex:${totals[b]}"></i>`).join("");
   $(".tape-count").innerHTML=bands.map(b=>`<span><i class="ink-${b}"></i>${bandNames[b]} <b>${totals[b]}</b></span>`).join("");
   $(".stamps").innerHTML=state.day.map(v=>`<button class="ink-${v.band}${state.focus.has(v.id)?" here":""}" data-id="${v.id}" data-action="open">
     <span>${esc(displayName(v))}</span><small>${v.state}</small><span class="sr"> · ${v.time} · 전체 기록</span></button>`).join("");
   grid.hidden=mapped;map.hidden=!mapped;
   $("#pinned-at").textContent=sig(f.date);
   reel.classList.toggle("time-view",mapped);
   $("#frame-map").setAttribute("aria-pressed",String(mapped));
   $("#frame-grid").setAttribute("aria-pressed",String(!mapped));
   const view=mapped?mapFrame(f,state,region):null;
   $(".map-frame").innerHTML=view?.figure||"";
   report.hidden=!view?.report;
   report.innerHTML=view?.report||"";
   if(location.hash.startsWith("#replay/"))history.replaceState(history.state,"",route());
 }
 function move(index){prevent();render(Number(index));}
 function format(isMap,selection=""){
   mapped=isMap;region=regionFor(selection);
   move(pos);
 }
 $("#frame-map").onclick=()=>{if(!mapped)format(true);};
 $("#frame-grid").onclick=()=>{if(mapped)format(false);};
 function unpin(){
   const old=region;
   format(true);
   const button=[...map.querySelectorAll("[data-where]")].find(b=>b.dataset.where===old);
   button?.focus({preventScroll:true});
   if(button&&matchMedia("(max-width:780px)").matches)button.scrollIntoView({block:"center"});
 }
 map.onclick=e=>{
   const button=e.target.closest("[data-where]");
   if(!button)return;
   if(button.dataset.where===region)return unpin();
   format(true,button.dataset.where);
   report.focus({preventScroll:true});
   const box=report.getBoundingClientRect();
   if(box.top<0||box.bottom>innerHeight)report.scrollIntoView({block:"start"});
 };
 report.onclick=e=>{if(e.target.closest("[data-unpin]"))unpin();};
 report.onkeydown=e=>{if(e.key==="Escape"){e.preventDefault();unpin();}};
 function open(vis,index=pos,scroll=true){
   if(vis)interrupt();
   reel.hidden=!vis;
   toggle.setAttribute("aria-expanded",String(vis));
   toggle.querySelector("span").textContent=vis?"시간순 접기":"시간순 다시 보기";
   if(vis)move(index);else {
     prevent();
     if(location.hash.startsWith("#replay/"))history.replaceState(null,"","#report");
   }
   if(scroll)jump(vis?"reel":"report");
 }
 toggle.onclick=()=>open(reel.hidden,reel.hidden?0:pos);
 $("#shut-tape").onclick=()=>{open(false);toggle.focus({preventScroll:true});};
 $("#step-back").onclick=()=>move(pos-1);
 $("#step-on").onclick=()=>move(pos+1);
 $("#to-end").onclick=()=>move(end);
 scope.onchange=()=>{choose(scope.value);move(0);};
 $("#choose-frame").onchange=e=>move(e.target.value);
 slider.oninput=e=>move(e.target.value);
 $("#reel-link").onclick=()=>{prevent();copy(model.edition.url+route());};
 play.onclick=()=>{
   if(interval){prevent();return;}
   interrupt();
   play.setAttribute("aria-pressed","true");play.innerHTML=icon("pause",16)+"정지";
   $("#reel-now").setAttribute("aria-live","off");
   if(pos===end)render(0);
   interval=setInterval(()=>{render(pos+1);if(pos===end)prevent();},7000);
 };
 reel.addEventListener("click",e=>{if(e.target.closest("a,[data-action=open],summary"))prevent();});
 document.addEventListener("visibilitychange",()=>{if(document.hidden)prevent();});
 if("IntersectionObserver"in window)new IntersectionObserver(([it])=>{if(!it.isIntersecting)prevent();}).observe(reel);
 return {
   stop:prevent,
   location:()=>reel.hidden?"":route(),
   hide(){if(!reel.hidden)open(false,pos,false);},
   visit(hash,params){
    if(!hash.startsWith("replay/"))return false;
    mapped=params?.get("view")==="map";
    region=mapped?regionFor(params.get("place")):"";
    choose(params?.get("scope"));
    const key=hash.slice(7);
    const at=frames.findIndex(f=>frameKey(f)===key);
    open(true,at===-1?end:at,false);
    requestAnimationFrame(()=>{
      if(reel.hidden)return;
      if(!mapped||key!=="latest"||region)return jump("reel");
      // The sticky scrubber must leave the legend and first row of markers in view.
      const sheet=reel.querySelector(".proof-sheet");
      sheet.style.scrollMarginTop=(reel.querySelector(".tape-controls").offsetHeight+8)+"px";
      sheet.focus({preventScroll:true});
      sheet.scrollIntoView({block:"start"});
    });
    return true;
   }
 };
}
