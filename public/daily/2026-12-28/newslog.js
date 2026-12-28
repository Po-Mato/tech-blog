// The event log is a projection of confirmed day-28 records only. The
// midnight ballot and the earlier call that prompted it remain linked apart.
import {mainEvent as primary,currentStage,stageTitle,displayName,quorum,people,countLabel,terminal,voteParts,nm,stamp,moment,search} from "./logic.js?v=cb9b93dbff6c";
import {eventStamp} from "./history.js?v=1a9c896f0c92";
import {icon,esc,tag,locationOf} from "./design.js?v=97d7960f30b2";

const status={all:"전체",decided:"가결·부결",seen:"진행 확인",other:"그 외 결론"};
function band(v){
 const stage=currentStage(v);
 if(["passed","rejected"].includes(stage))return "decided";
 return terminal.includes(stage)?"other":"seen";
}
export function confirmed(rows){
 return rows.filter(v=>v.day===28&&primary(v));
}
export function listing(rows,{q="",view="all",order="recent"}={}){
 const list=confirmed(rows).filter(v=>search(v,q));
 const groups=Object.keys(status).map(id=>({
  id,label:status[id],count:id==="all"?list.length:list.filter(v=>band(v)===id).length
 }));
 const visible=list.filter(v=>view==="all"||band(v)===view).sort((a,b)=>{
   const diff=order==="time"?a.time.localeCompare(b.time):order==="school"?0:
    moment(primary(b).date)-moment(primary(a).date);
   return diff||displayName(a).localeCompare(displayName(b),"ko");
 });
 return {groups,visible};
}
function eventTime(e){
 return e.observed?"화면 확인":e.report?"보도·게시":e.date.length===2?"시각 미상":e.approx?"근사 시각":"기준 시각";
}
export function logCsv(list,{sources,edition}){
 const head=["학교","캠퍼스","지역","소집일","공고 구분","공고 시각","개회 기준","기록일","기록 시각","시각 유형","확인 내용","인원 구분","인원","추산","안건","투표","찬성","반대","기권","무효","나머지 세부 미확인","설명","기록별 근거","확인 기준 KST"];
 return [head,...list.flatMap(v=>v.events.map(e=>{
   const ballot=e.vote;
   const missing=ballot?voteParts(ballot).find(s=>s.key==="unknown")?.count:undefined;
   return [v.name,v.campus,v.area,"2026-12-"+v.day,v.label||"소집",v.time,quorum(v),"2026-12-"+e.date.slice(0,2),e.date.slice(3),eventTime(e),stageTitle(e),
    e.attendance!=null?(e.basis||"출석"):"",e.attendance,e.estimated?"추산":"",e.agenda,ballot?.total,ballot?.yes,ballot?.no,ballot?.abstain,ballot?.invalid,missing,e.body,
    e.refs.map(k=>sources[k].url).join(" "),edition.asOf];
 }))];
}
function observations(v){
 const values=v.events.filter(e=>e.attendance!=null);
 if(!values.length)return "";
 const explicit=values.every(e=>e.date.length>2&&!e.noScale&&!e.report&&!e.observed&&!e.estimated&&!e.approx&&e.date.startsWith("28 "));
 const sameLabel=new Set(values.map(e=>e.basis||"출석")).size===1;
 const only=values.length===1;
 const ticks=values.map(e=>`<li>
 <time>${explicit?e.date.slice(3):eventStamp(e)}</time>
 <b>${explicit&&sameLabel?people(e.attendance):esc(countLabel(e))}</b>
 </li>`).join("");
 const label=explicit&&sameLabel?(values[0].basis||"출석")+(only?"":" 추이"):"인원 기록";
 return `<div class="samples"><p>${esc(label)}</p><ol aria-label="${esc(label)}">${ticks}</ol></div>`;
}
function summary(v,{edition,sources}){
 const e=primary(v);
 const refs=e.refs.map(k=>{
   const s=sources[k];
   return `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${esc(s.title)}">${esc(s.by)} ${icon("out",13)}<span class="sr">${esc(s.title)} 새 창</span></a>`;
 }).join("");
 const vote=e.vote;
 const tagText=vote?`<p class="log-figures">${esc(e.agenda)} · 투표 ${people(vote.total)}<br>${voteParts(vote).map(p=>`<span>${p.name} <b>${nm(p.count)}</b></span>`).join("")}</p>`
   :`<p>${esc(e.body)}</p>`;
 const history=v.events.length>1?"전체 "+v.events.length+"건":"상세";
 return `<article class="log-item">
 <div><div class="log-place">${esc(locationOf(v))} · ${v.time} ${v.label||"소집 공고"}</div>
 <h4><button class="who" data-id="${v.id}" data-action="open">${esc(displayName(v))} ${icon("arrow",15)}</button></h4>
 <div class="log-need">개회 기준 ${esc(quorum(v))}</div></div>
 <div class="log-news"><div class="log-time">${tag(v,edition.asOf)}<time>${eventStamp(e)}</time></div>
 ${tagText}${observations(v)}
 <div class="log-refs">${refs}<button data-action="open" data-id="${v.id}">${history} 보기 ${icon("next",13)}</button></div></div></article>`;
}
export function logSection(edition){
 return `<section id="ledger" class="reel js" aria-labelledby="ledger-name" hidden>
  <div class="deck-head"><h3 id="ledger-name">경과와 결과</h3><button id="log-link">${icon("link",16)}목록 링크</button></div>
  <p class="reel-note">${stamp(edition.asOf)} KST까지 경과가 확인된 28일 소집 건입니다. 같은 학교의 시각별 인원은 더하지 않습니다.</p>
  <div class="log-filters">
  <div class="searchbox"><label for="log-q" class="sr">경과와 결과에서 학교 검색</label>${icon("search",18)}<input id="log-q" maxlength="72" type="search" autocomplete="off" placeholder="학교·캠퍼스·지역"></div>
  <select id="log-order" aria-label="경과와 결과 정렬"><option value="recent">최근 기록순</option><option value="time">공고 시각순</option><option value="school">학교 이름순</option></select>
  <div role="group" id="log-tabs" aria-label="경과와 결과 필터">${Object.entries(status).map(([k,t])=>`<button data-log="${k}" aria-pressed="${k==="all"}">${t} <b>0</b></button>`).join("")}</div>
  </div>
  <div class="log-meta"><span id="log-n" role="status"></span><button class="return-filter" aria-label="검색 · 경과와 결과 필터로 돌아가기" data-find="log-q">${icon("top",15)}검색</button><button id="log-export" aria-label="기록별 근거 CSV 받기">${icon("download",16)}<span>기록별 근거 </span>CSV</button></div>
  <div id="log-list"></div>
  <div id="log-none" hidden><p>조건에 맞는 기록이 없습니다.</p><button id="log-reset" class="outline">전체 경과 보기</button></div>
  <div class="log-explain"><p>가결·부결은 해당 안건의 결과입니다. 다른 결론에는 미개회, 취소·연기, 의견 수렴과 의결 없이 종료한 경우가 포함됩니다. 출석만으로 개회를 판단하지 않습니다.</p>
  <button data-action="open" data-id="knut">전날 소집된 의왕의 자정 이후 표결 ${icon("arrow",15)}</button></div>
  <div class="reel-lower"><button id="log-hide">경과 접기 ${icon("top",15)}</button></div>
 </section>`;
}

export function wireLog(model,{jump,copy,writeCsv,interrupt}){
 const $=s=>document.querySelector(s);
 const ledger=$("#ledger"),button=$("#show-log"),query=$("#log-q"),sort=$("#log-order");
 const tabs=[...ledger.querySelectorAll("[data-log]")];
 let filter="all",hits=[];
 function route(){
   const params=new URLSearchParams();
   if(filter!=="all")params.set("view",filter);
   if(sort.value!=="recent")params.set("sort",sort.value);
   if(query.value.trim())params.set("q",query.value.trim());
   return "#ledger"+(params.size?"?"+params:"");
 }
 function render(){
  const {groups,visible}=listing(model.rows,{q:query.value.trim(),order:sort.value,view:filter});
  hits=visible;
  for(const g of groups){
   const b=tabs.find(el=>el.dataset.log===g.id);
   b.setAttribute("aria-pressed",String(filter===g.id));b.querySelector("b").textContent=g.count;
  }
  const count=hits.reduce((n,v)=>n+v.events.length,0);
  $("#log-n").textContent="총회 "+hits.length+"건 · 경과 "+count+"건";
  $("#log-list").innerHTML=hits.map(v=>summary(v,model)).join("");
  $("#log-none").hidden=!!hits.length;
  $("#log-export").disabled=!hits.length;
 }
 function toggle(visible,scroll=true){
  if(visible)interrupt();
  ledger.hidden=!visible;
  button.setAttribute("aria-expanded",String(visible));
  button.querySelector("span").textContent=visible?"경과·결과 접기":"경과·결과 보기";
  if(visible)render();
  else if(location.hash.startsWith("#ledger"))history.replaceState(null,"","#report");
  if(scroll)jump(visible?"ledger":"report");
 }
 button.onclick=()=>toggle(ledger.hidden);
 $("#log-hide").onclick=()=>{toggle(false);button.focus({preventScroll:true});};
 $("#log-reset").onclick=()=>{filter="all";query.value="";render();query.focus({preventScroll:true});};
 query.oninput=sort.onchange=render;
 for(const b of tabs)b.onclick=()=>{filter=b.dataset.log;render();};
 $("#log-link").onclick=()=>copy(model.edition.url+route());
 $("#log-export").onclick=()=>writeCsv(logCsv(hits,model),"campus-evidence-20261228");
 return {
  location:()=>ledger.hidden?"":route(),
  hide(){if(!ledger.hidden)toggle(false,false);},
  visit(hash,params){
   if(hash!=="ledger")return false;
   const view=params.get("view"),order=params.get("sort");
   filter=Object.hasOwn(status,view)?view:"all";
   sort.value=["time","school"].includes(order)?order:"recent";
   query.value=(params.get("q")||"").slice(0,72);
   toggle(true,false);requestAnimationFrame(()=>jump("ledger"));return true;
  }
 };
}
