// Count calls and motions independently. A second resolution can have
// different voters, a different outcome or no breakdown at all.
import {decision,secondaryStatus,displayName,stages,moment,search,stamp,voteParts,eventSource,csvSource,voteLabel,voteShare,voteBases,nm} from "./logic.js?v=95768e3d3efb";
import {scaleNo,scalePrompt,scaleLead} from "./scale.js?v=0155e8c20795";
import {eventStamp} from "./history.js?v=055bc6d29820";
import {ballots,esc,icon,narrative,privateSource} from "./design.js?v=dadbb86dd923";

const modes={all:"모든 안건",main:"주요 안건",extra:"후속·별도 안건",counts:"표수 확인"};
const category=e=>e.procedural?"절차 안건":e.stage==="follow"?"후속·별도 안건":"주요 안건";
export function resolved(rows){
 return rows.filter(row=>row.events.some(decision)).map(row=>{
   const items=row.events.filter(decision);
   const latest=moment(items.at(-1).date);
   // Resolutions may be announced or checked out of order. The main
   // motion can itself come after a vote granting deliberation powers.
   items.sort((a,b)=>scaleNo(row,a)-scaleNo(row,b));
   return {row,items,latest};
 }).sort((a,b)=>b.row.day-a.row.day||b.latest-a.latest||displayName(a.row).localeCompare(displayName(b.row),"ko"));
}
export function selectMotions(all,{kind="all",query="",day=""}={}){
 return all.filter(({row})=>(!day||String(row.day)===day)&&search(row,query)).map(({row,items})=>({
   row,items:items.filter(e=>kind==="counts"?!!e.vote:kind==="extra"?e.stage==="follow":kind==="main"?e.stage!=="follow":true)
 })).filter(v=>v.items.length);
}
export function motionCsv(groups,model,rates=false){
 const cols=["학교","캠퍼스","소집일","공고 시각","유형","의결 안건","결과","기록 시점과 구분","투표","찬성","반대","기권","무효","그 외","세부 미확인","근거 설명","해당 안건 원문","확인 기준 KST","기권·무효 합계","표결 때 인원 구분","표결 때 인원","인원과 투표수의 차이","해당 인원 대비 찬성(%)"];
 const keys=rates?Object.keys(voteLabel):[];
 cols.push(...keys.map(k=>voteLabel[k]+" 비율(%)"));
 return [cols,...groups.flatMap(({row:v,items})=>items.map(e=>{
   const tally=e.vote,base=voteBases(e);
   const parts=tally?voteParts(tally):[];
   const rest=parts.find(p=>p.key==="unknown")?.count;
   const ratios=keys.map(k=>{
     const n=parts.find(p=>p.key===k)?.count;
     return n==null?undefined:Number((n*100/tally.total).toFixed(4));
   });
   return [v.name,v.campus,"2026-12-"+v.day,v.time,category(e),e.agenda,stages[decision(e)],eventStamp(e),
     tally?.total,tally?.yes,tally?.no,tally?.abstain,tally?.invalid,tally?.other,rest,e.body,
     e.refs.map(k=>csvSource(eventSource(model.sources,k,e))).join(" "),model.edition.asOf,tally?.abstainInvalid,
     base?.label,base?.n,base?.difference,base?Number((tally.yes*100/base.n).toFixed(4)):undefined,...ratios];
 }))];
}
function motionReferences(e,sources){
 return e.refs.map(k=>{
   const s=eventSource(sources,k,e);
   if(s.privateAt)return privateSource(s);
   return `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${esc(s.title)}">${esc(s.by)} ${icon("out",12)}<span class="sr">${esc(s.title)} 새 창</span></a>`;
 }).join("");
}

const proxyButton=(v,e)=>v.proxy&&e.stage==="passed"?`<button class="js why-proxy" data-action="proxy">개회 인원과 투표수가 다른 이유 ${icon("down",14)}</button>`:"";
function compareBases(e){
 const base=voteBases(e);
 if(!base)return "";
 return `<span class="vote-bases">
 <span class="base-caption">찬성 ${nm(e.vote.yes)}표를 무엇으로 나눴나요?</span>
 <span class="base-row">투표수 <span>${nm(e.vote.total)}표</span><b>${base.ballots}</b></span>
 <span class="base-row">${base.label} 인원 <span>${nm(base.n)}명</span><b>${base.present}</b></span>
 </span>`;
}
export function shareList(groups,sources){
 return groups.flatMap(({row:v,items})=>items.map(e=>{
   const parts=e.vote?voteParts(e.vote):[];
   const name=esc(displayName(v));
   const title=e.procedural?"절차":e.stage==="follow"?"후속·별도":"주요";
   const text=parts.length?`<span class="rate-strip" aria-hidden="true">${parts.map(p=>`<i class="v-${p.key}" style="width:${p.count/e.vote.total*100}%"></i>`).join("")}</span>
     <span class="rate-values">${parts.map(p=>`<span><span class="rate-label"><i aria-hidden="true" class="v-${p.key}"></i>${esc(p.name)}</span><b>${nm(p.count)}표</b><span>${voteShare(p.count,e.vote.total)}</span></span>`).join("")}</span>`
     :`<span class="rate-unknown">${e.review?"표수 대조 중":"표수 미확인"}</span>`;
   return `<details class="motion-rate" data-rate-school="${v.id}">
   <summary><span class="rate-title"><strong>${name}</strong> <span>${title} · ${esc(stages[decision(e)])}</span>
   <b>${e.vote?"총 "+nm(e.vote.total)+"표":""}</b>${icon("down",15)}</span>
   <span class="rate-agenda">${esc(e.agenda)}</span>
   <span class="rate-marks">${text}</span>${compareBases(e)}</summary>
   <div class="rate-proof"><div><a data-action="open" data-id="${v.id}" href="#row-${v.id}">${name} 기록 ${icon("arrow",14)}</a>
    <span>12.${v.day} ${v.time} ${esc(v.label||"소집")}</span></div>
    <p><time>${eventStamp(e)}</time>　${narrative(e.body)}</p>${proxyButton(v,e)}${scalePrompt(v,e)}<div class="motion-sources">${motionReferences(e,sources)}</div></div>
   </details>`;
 })).join("");
}
function card(v,e,sources){
 const references=motionReferences(e,sources);
 const title=e.explain||(e.vote?"집계 근거":"의결 근거");
 const proof=e.review?"":`<details class="motion-proof"><summary><span class="sr">${esc(displayName(v))} ${category(e)} </span>${esc(title)} ${icon("down",14)}</summary>
 <p>${narrative(e.body)}</p>${proxyButton(v,e)}${scalePrompt(v,e)}</details>`;
 return `<div class="motion-line"><div class="motion-name">
 <small>${category(e)}</small><h5>${esc(e.agenda)} <strong>${stages[decision(e)]}</strong></h5>
 <time>${eventStamp(e)}</time><div class="motion-sources">${references}</div>
 </div>${e.vote?ballots(e.vote):e.review?`<div class="motion-review"><b>결과 확인 · 표수 대조 중</b><p>${narrative(e.body)}</p></div>`:'<p class="no-count">표수 미확인</p>'}${compareBases(e)}${proof}</div>`;
}
function report({row:v,items},sources){
 return `<article data-school="${v.id}"><div><div class="motion-call">12.${v.day} ${v.time} ${v.label||"소집"}</div>
 <h4><a data-action="open" data-id="${v.id}" href="#row-${v.id}">${esc(displayName(v))} ${icon("arrow",15)}</a></h4>
 </div><div>${items.map(e=>card(v,e,sources)).join("")}</div></article>`;
}
const count=groups=>groups.reduce((sum,g)=>sum+g.items.length,0);
function agendaMap(rows){
 const pending=rows.filter(v=>secondaryStatus(v)==="pending").length;
 const covered=rows.filter(v=>secondaryStatus(v)==="covered").length;
 if(!pending&&!covered)return "";
 function link(count,type,label){
   const text=`${label} <b>${count}곳</b>`;
   return count?`<a href="#map?type=${type}">${text} ${icon("map",16)}<span class="sr"> 지도 열기</span></a>`:`<span>${text}</span>`;
 }
 return `<div class="js agenda-map">
 <span>28일 소집분 · 주요 안건을 의결한 곳 중 다른 안건도 있는 ${pending+covered}곳</span>
 <div>${link(covered,"covered","결과 확인")}${link(pending,"pending","결과 미확인")}</div>
 <small>공고에 실린 다른 안건 중 결과를 확인하지 못한 게 하나라도 있으면 ‘미확인’에 포함합니다.</small></div>`;
}
export function motionSection({rows,sources,edition}){
 const groups=resolved(rows);
 const today=groups.filter(g=>g.row.day===28);
 return `<details id="results">
 <summary><h3>${icon("check",18)}<b>안건별 의결표</b><span>28일 소집분 ${count(today)}건 · 전날 소집분 ${count(groups)-count(today)}건</span>${icon("down",16)}</h3></summary>
 <div class="motion-desk">
 <p>${stamp(edition.asOf)} KST까지 가결·부결이 확인된 안건만 실었습니다. 같은 총회라도 안건마다 투표 인원이 다를 수 있습니다. 학교가 기권과 무효를 합산한 경우 합계만 표시하고 두 칸은 비워 둡니다.</p>
 ${agendaMap(rows)}
 ${scaleLead(rows)}
 <div class="rate-switch js" role="group" aria-label="의결표 보기 방식">
  <button id="motion-full" aria-pressed="true" aria-controls="motion-list">안건 상세</button>
  <button id="motion-rates" aria-pressed="false" aria-controls="motion-comparison">표수·비율 비교</button>
 </div>
 <div class="motion-fields js"><div class="searchbox"><label for="motion-q" class="sr">의결표에서 학교·캠퍼스·지역 찾기</label>${icon("search",17)}<input id="motion-q" type="search" placeholder="학교·캠퍼스·지역" maxlength="72" autocomplete="off"></div>
 <select id="motion-day" aria-label="의결표의 소집일"><option value="">모든 소집일</option><option value="28">28일 소집</option><option value="27">27일 소집</option></select>
 <select id="motion-kind" aria-label="의결표의 안건 구분">${Object.entries(modes).map(([k,label])=>`<option value="${k}">${label}</option>`).join("")}</select></div>
 <div class="motion-tools js"><span id="motion-n" role="status"></span>
 <button id="motion-link">${icon("link",15)}의결표 링크</button><button id="motion-file" aria-label="선택한 의결표 CSV 받기">${icon("download",15)}CSV</button>
 <button id="motion-print" aria-label="선택한 의결표 A4 인쇄" disabled>${icon("print",15)}A4 인쇄</button></div>
 <div id="motion-scale" hidden>색 막대는 안건별 총투표수로 나눈 비율입니다. 투표하지 않은 학생의 의견은 알 수 없습니다. 같은 표결에서 재석·현장 인원이 투표수와 다르게 확인된 경우 두 기준의 찬성률을 함께 실었습니다. 소수 첫째 자리까지 반올림해 합계가 100%와 조금 다를 수 있습니다. 행을 열어 출처를 확인하세요.</div>
 <div id="motion-comparison" hidden></div>
 <div id="motion-list">${groups.map(g=>report(g,sources)).join("")}</div>
 <div id="motion-none" hidden><p>조건에 맞는 의결 기록이 없습니다.</p><button id="motion-reset" class="outline">전체 안건 보기</button></div>
 <p class="motion-end">27일 소집 후 자정을 넘긴 의왕의 의결은 28일 소집 건수에서 뺐습니다. 표수 미확인은 결과만 확인된 경우입니다. 자료가 다를 때는 채택한 수치의 근거를 안건 아래에 적었습니다. 내역을 가리기 어려운 경우에는 표수 계산을 보류합니다. CSV의 빈칸은 미확인, 0은 해당 표가 없다고 확인된 경우입니다. 비교 보기의 CSV에는 비율을 소수 넷째 자리까지 담습니다.</p>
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
     const mod=await import("./motion-print.js?v=1add311ecfa8");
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
 let hits=all,rates=false;
 const full=$("#motion-full"),compact=$("#motion-rates"),comparison=$("#motion-comparison");
 const cards=[...panel.querySelectorAll("article")];
 function route(){
  const params=new URLSearchParams();
  if(q.value.trim())params.set("q",q.value.trim());
  if(day.value)params.set("day",day.value);
  if(kind.value!=="all")params.set("kind",kind.value);
  if(rates)params.set("view","rates");
  return "#results"+(params.size?"?"+params:"");
 }
 function render(){
  hits=selectMotions(all,{query:q.value.trim(),day:day.value,kind:kind.value});
  for(const [i,{row,items}] of all.entries()){
    const show=hits.find(g=>g.row===row);
    cards[i].hidden=!show;
    if(show)cards[i].querySelectorAll(".motion-line").forEach((el,j)=>{el.hidden=!show.items.includes(items[j]);});
  }
  full.setAttribute("aria-pressed",String(!rates));
  compact.setAttribute("aria-pressed",String(rates));
  comparison.hidden=!rates;
  $("#motion-scale").hidden=!rates||!hits.length;
  $("#motion-list").hidden=rates;
  if(rates)comparison.innerHTML=shareList(hits,model.sources);
  else comparison.replaceChildren();
  $("#motion-n").textContent="총회 "+hits.length+"건 · 의결 "+count(hits)+"건";
  $("#motion-none").hidden=!!hits.length;
  $("#motion-file").disabled=!hits.length;
  print.disabled=!hits.length||loading;
 }
 function select(params){
  rates=params.get("view")==="rates";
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
 function onChange(){
   render();
   if(rates||location.hash.startsWith("#results?"))history.replaceState(history.state,"",route());
 }
 full.onclick=()=>{if(rates){rates=false;onChange();}};
 compact.onclick=()=>{if(!rates){rates=true;onChange();}};
 q.oninput=kind.onchange=day.onchange=onChange;
 $("#motion-link").onclick=()=>copy(model.edition.url+route());
 $("#motion-file").onclick=()=>writeCsv(motionCsv(hits,model,rates),rates?"campus-motions-rates-20261228":"campus-motions-20261228");
 $("#motion-reset").onclick=()=>{q.value="";day.value="";kind.value="all";onChange();jump("results");q.focus({preventScroll:true});};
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
