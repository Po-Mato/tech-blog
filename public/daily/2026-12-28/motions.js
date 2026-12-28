// Count calls and motions independently. A second resolution can have
// different voters, a different outcome or no breakdown at all.
import {decision,displayName,stages,moment,search,stamp,voteParts,eventSource,csvSource} from "./logic.js?v=6dd08bc76478";
import {eventStamp} from "./history.js?v=bfa900c8b778";
import {ballots,esc,icon,narrative,privateSource} from "./design.js?v=588b8aa9ad3e";

const modes={all:"모든 안건",main:"주요 안건",extra:"후속·별도 안건",counts:"표수 확인"};
const category=e=>e.stage==="follow"?"후속·별도 안건":"주요 안건";
export function resolved(rows){
 return rows.filter(row=>row.events.some(decision)).map(row=>{
   const items=row.events.filter(decision);
   return {row,items,latest:moment(items.at(-1).date)};
 }).sort((a,b)=>b.row.day-a.row.day||b.latest-a.latest||displayName(a.row).localeCompare(displayName(b.row),"ko"));
}
export function selectMotions(all,{kind="all",query="",day=""}={}){
 return all.filter(({row})=>(!day||String(row.day)===day)&&search(row,query)).map(({row,items})=>({
   row,items:items.filter(e=>kind==="counts"?!!e.vote:kind==="extra"?e.stage==="follow":kind==="main"?e.stage!=="follow":true)
 })).filter(v=>v.items.length);
}
export function motionCsv(groups,model){
 const cols=["학교","캠퍼스","소집일","공고 시각","유형","의결 안건","결과","기록 시점과 구분","투표","찬성","반대","기권","무효","그 외","세부 미확인","근거 설명","해당 안건 원문","확인 기준 KST","기권·무효 합계"];
 return [cols,...groups.flatMap(({row:v,items})=>items.map(e=>{
   const tally=e.vote;
   const rest=tally?voteParts(tally).find(p=>p.key==="unknown")?.count:undefined;
   return [v.name,v.campus,"2026-12-"+v.day,v.time,category(e),e.agenda,stages[decision(e)],eventStamp(e),
     tally?.total,tally?.yes,tally?.no,tally?.abstain,tally?.invalid,tally?.other,rest,e.body,
     e.refs.map(k=>csvSource(eventSource(model.sources,k,e))).join(" "),model.edition.asOf,tally?.abstainInvalid];
 }))];
}
function card(v,e,sources){
 const references=e.refs.map(k=>{
   const s=eventSource(sources,k,e);
   if(s.privateAt)return privateSource(s);
   return `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${esc(s.title)}">${esc(s.by)} ${icon("out",12)}<span class="sr">${esc(s.title)} 새 창</span></a>`;
 }).join("");
 const title=e.explain||(e.vote?"집계 근거":"의결 근거");
 const proof=e.review?"":`<details class="motion-proof"><summary><span class="sr">${esc(displayName(v))} ${category(e)} </span>${esc(title)} ${icon("down",14)}</summary>
 <p>${narrative(e.body)}</p></details>`;
 return `<div class="motion-line"><div class="motion-name">
 <small>${category(e)}</small><h5>${esc(e.agenda)} <strong>${stages[decision(e)]}</strong></h5>
 <time>${eventStamp(e)}</time><div class="motion-sources">${references}</div>
 </div>${e.vote?ballots(e.vote):e.review?`<div class="motion-review"><b>결과 확인 · 표수 대조 중</b><p>${narrative(e.body)}</p></div>`:'<p class="no-count">표수 미확인</p>'}${proof}</div>`;
}
function report({row:v,items},sources){
 return `<article data-school="${v.id}"><div><div class="motion-call">12.${v.day} ${v.time} ${v.label||"소집"}</div>
 <h4><a data-action="open" data-id="${v.id}" href="#row-${v.id}">${esc(displayName(v))} ${icon("arrow",15)}</a></h4>
 </div><div>${items.map(e=>card(v,e,sources)).join("")}</div></article>`;
}
const count=groups=>groups.reduce((sum,g)=>sum+g.items.length,0);
export function motionSection({rows,sources,edition}){
 const groups=resolved(rows);
 const today=groups.filter(g=>g.row.day===28);
 return `<details id="results">
 <summary><h3>${icon("check",18)}<b>안건별 의결표</b><span>28일 소집분 ${count(today)}건 · 전날 소집분 ${count(groups)-count(today)}건</span>${icon("down",16)}</h3></summary>
 <div class="motion-desk">
 <p>${stamp(edition.asOf)} KST까지 가결·부결이 확인된 안건만 실었습니다. 같은 총회라도 안건마다 투표 인원이 다를 수 있습니다. 학교가 기권과 무효를 합산한 경우 합계만 표시하고 두 칸은 비워 둡니다.</p>
 <div class="motion-fields js"><div class="searchbox"><label for="motion-q" class="sr">의결표에서 학교·캠퍼스·지역 찾기</label>${icon("search",17)}<input id="motion-q" type="search" placeholder="학교·캠퍼스·지역" maxlength="72" autocomplete="off"></div>
 <select id="motion-day" aria-label="의결표의 소집일"><option value="">모든 소집일</option><option value="28">28일 소집</option><option value="27">27일 소집</option></select>
 <select id="motion-kind" aria-label="의결표의 안건 구분">${Object.entries(modes).map(([k,label])=>`<option value="${k}">${label}</option>`).join("")}</select></div>
 <div class="motion-tools js"><span id="motion-n" role="status"></span>
 <button id="motion-link">${icon("link",15)}의결표 링크</button><button id="motion-file" aria-label="선택한 의결표 CSV 받기">${icon("download",15)}CSV</button>
 <button id="motion-print" aria-label="선택한 의결표 A4 인쇄" disabled>${icon("print",15)}A4 인쇄</button></div>
 <div id="motion-list">${groups.map(g=>report(g,sources)).join("")}</div>
 <div id="motion-none" hidden><p>조건에 맞는 의결 기록이 없습니다.</p><button id="motion-reset" class="outline">전체 안건 보기</button></div>
 <p class="motion-end">27일 소집 후 자정을 넘긴 의왕의 의결은 28일 소집 건수에서 뺐습니다. 표수 미확인은 결과만 확인된 경우입니다. 자료가 다를 때는 채택한 수치의 근거를 안건 아래에 적었습니다. 내역을 가리기 어려운 경우에는 표수 계산을 보류합니다. CSV의 빈칸은 미확인, 0은 해당 표가 없다고 확인된 경우입니다.</p>
 <div class="reel-lower js"><button id="motion-hide">의결표 접기 ${icon("top",15)}</button></div></div>
 </details>`;
}
export function wireMotions(model,{copy,writeCsv,jump,interrupt,toast}){
 const $=q=>document.querySelector(q);
 const panel=$("#results"),q=$("#motion-q"),day=$("#motion-day"),kind=$("#motion-kind");
 const all=resolved(model.rows);
 const print=$("#motion-print");
 let printer,loading=false;
 async function prepare(){
   if(!panel.open||printer||loading)return;
   loading=true;
   try{
     const mod=await import("./motion-print.js?v=07e633d33ed3");
     printer=mod.printMotions;
   }catch{
     // Keep CSV, links and the interactive list working offline.
   }finally{
     loading=false;
     print.disabled=!hits.length;
   }
 }
 panel.addEventListener("toggle",prepare);
 print.onclick=async()=>{
   if(!printer)await prepare();
   if(!printer){toast("인쇄 파일을 불러오지 못했습니다. 연결을 확인해 주세요.");return;}
   if(!hits.length||!panel.open)return;
   try{printer(hits,model,route());}catch{toast("인쇄 창을 열지 못했습니다. CSV로도 저장할 수 있습니다.");}
 };
 let hits=all;
 const cards=[...panel.querySelectorAll("article")];
 function route(){
  const params=new URLSearchParams();
  if(q.value.trim())params.set("q",q.value.trim());
  if(day.value)params.set("day",day.value);
  if(kind.value!=="all")params.set("kind",kind.value);
  return "#results"+(params.size?"?"+params:"");
 }
 function render(){
  hits=selectMotions(all,{query:q.value.trim(),day:day.value,kind:kind.value});
  for(const [i,{row,items}] of all.entries()){
    const show=hits.find(g=>g.row===row);
    cards[i].hidden=!show;
    if(show)cards[i].querySelectorAll(".motion-line").forEach((el,j)=>{el.hidden=!show.items.includes(items[j]);});
  }
  $("#motion-n").textContent="총회 "+hits.length+"건 · 의결 "+count(hits)+"건";
  $("#motion-none").hidden=!!hits.length;
  $("#motion-file").disabled=!hits.length;
  print.disabled=!hits.length||loading;
 }
 function select(params){
  const date=params.get("day"),view=params.get("kind");
  day.value=["28","27"].includes(date)?date:"";
  kind.value=Object.hasOwn(modes,view)?view:"all";
  q.value=(params.get("q")||"").slice(0,72);
  render();
 }
 function clearLink(){
  if(location.hash==="#results"||location.hash.startsWith("#results?"))history.replaceState(null,"","#report");
 }
 // Native toggle events can arrive after a new deep link. Update the old
 // fragment only in the action that requested a close.
 panel.querySelector("summary").onclick=()=>{
   if(panel.open)clearLink();else interrupt();
 };
 q.oninput=kind.onchange=day.onchange=render;
 $("#motion-link").onclick=()=>copy(model.edition.url+route());
 $("#motion-file").onclick=()=>writeCsv(motionCsv(hits,model),"campus-motions-20261228");
 $("#motion-reset").onclick=()=>{select(new URLSearchParams());jump("results");q.focus({preventScroll:true});};
 $("#motion-hide").onclick=()=>{clearLink();panel.open=false;jump("results");panel.querySelector("summary").focus({preventScroll:true});};
 render();void prepare();
 return {
  location:()=>panel.open?route():"",
  hide(){if(panel.open){clearLink();panel.open=false;}},
  visit(hash,params){
    if(hash!=="results")return false;
    select(params);interrupt();panel.open=true;requestAnimationFrame(()=>jump("results"));return true;
  }
 };
}
