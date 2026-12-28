// The event log is a projection of confirmed day-28 records only. The
// midnight ballot and the earlier call that prompted it remain linked apart.
import {mainEvent as primary,currentStage,stageTitle,displayName,quorum,people,countLabel,terminal,voteParts,nm,stamp,moment,search,eventSource,csvSource} from "./logic.js?v=7f0154c84a4b";
import {cutoff,keyFor,changedItems,editionFilter,revisionView} from "./changes.js?v=810e25655634";
import {eventStamp} from "./history.js?v=1f40d448bc13";
import {icon,esc,tag,locationOf,narrative,privateSource} from "./design.js?v=e315a58ba0ec";

const status={all:"전체",decided:"가결·부결",seen:"진행 확인",other:"그 외 결론"};
function band(v){
 const stage=currentStage(v);
 if(["passed","rejected"].includes(stage))return "decided";
 return terminal.includes(stage)?"other":"seen";
}
export function confirmed(rows){
 return rows.filter(v=>v.day===28&&primary(v));
}
// Use the printed KST date of the record. Publication editions are a
// separate dimension: an older event may be confirmed after midnight.
const hourKey=e=>e.date.length>2?e.date.slice(0,5).replace(" ","-"):"";
const within=(e,k)=>k.length===2?e.date.slice(0,2)===k:hourKey(e)===k;
export function hours(rows){
 const dates=new Map();
 for(const row of confirmed(rows))for(const e of row.events){
   const d=e.date.slice(0,2);
   if(!dates.has(d))dates.set(d,new Set());
   if(hourKey(e))dates.get(d).add(hourKey(e));
 }
 return [...dates.keys()].sort().reverse().flatMap(d=>[
   [d,d==="29"?"29일 0시 이후":d+"일 전체"],
   ...[...dates.get(d)].sort().reverse().map(k=>[k,d+"일 "+k.slice(3)+":00~"+k.slice(3)+":59"])
 ]);
}
export function listing(rows,{q="",view="all",order="recent",changes=null,cut=-1,edits=false,when=""}={}){
 const bySchool=new Map();
 const list=confirmed(rows).filter(v=>search(v,q)).filter(v=>{
   const compare=changes&&cut>=0;
   if(!compare&&!when)return true;
   let entries=compare?changedItems(v,changes,cut,edits):v.events.map(e=>({e})).reverse();
   if(when)entries=entries.filter(t=>within(t.e,when));
   if(!entries.length)return false;
   bySchool.set(v.id,entries);return true;
 });
 const groups=Object.keys(status).map(id=>({
  id,label:status[id],count:id==="all"?list.length:list.filter(v=>band(v)===id).length
 }));
 const last=v=>{
  const item=bySchool.get(v.id)?.[0];
  return moment(item?.at||item?.e.date||primary(v).date);
 };
 const visible=list.filter(v=>view==="all"||band(v)===view).sort((a,b)=>{
   const diff=order==="time"?a.time.localeCompare(b.time):order==="school"?0:
    last(b)-last(a)||moment(primary(b).date)-moment(primary(a).date);
   return diff||displayName(a).localeCompare(displayName(b),"ko");
 });
 return {groups,visible,bySchool};
}
function eventTime(e){
 return e.observed?"화면 확인":e.report?"보도·게시":e.date.length===2?"시각 미상":e.approx?"근사 시각":"기준 시각";
}
export function logCsv(list,{sources,edition,changes},bySchool=null,cut=-1){
 const head=["학교","캠퍼스","지역","소집일","공고 구분","공고 시각","개회 기준","기록일","기록 시각","시각 유형","확인 내용","인원 구분","인원","추산","안건","투표","찬성","반대","기권","무효","나머지 세부 미확인","설명","기록별 근거","확인 기준 KST"];
 const changesOnly=bySchool&&cut>=0;
 if(changesOnly)head.push("비교 기준판 KST","변경","최초 반영판 KST","최종 반영판 KST");
 head.push("그 외","표수 대조 중","기권·무효 합계");
 return [head,...list.flatMap(v=>(bySchool?.get(v.id)??v.events.map(e=>({e}))).map(({e,action,at,first})=>{
   const ballot=e.vote;
   const missing=ballot?voteParts(ballot).find(s=>s.key==="unknown")?.count:undefined;
   return [v.name,v.campus,v.area,"2026-12-"+v.day,v.label||"소집",v.time,quorum(v),"2026-12-"+e.date.slice(0,2),e.date.slice(3),eventTime(e),stageTitle(e),
    e.attendance!=null?(e.basis||"출석"):"",e.attendance,e.estimated?"추산":"",e.agenda,ballot?.total,ballot?.yes,ballot?.no,ballot?.abstain,ballot?.invalid,missing,e.body,
    e.refs.map(k=>csvSource(eventSource(sources,k,e))).join(" "),edition.asOf,...(changesOnly?[changes.times[cut],action,first,at]:[]),ballot?.other,e.review?"대조 중":"",ballot?.abstainInvalid];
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
function summary(v,{edition,sources},items){
 const e=primary(v);
 const refs=e.refs.map(k=>{
   const s=eventSource(sources,k,e);
   if(s.privateAt)return privateSource(s);
   return `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${esc(s.title)}">${esc(s.by)} ${icon("out",13)}<span class="sr">${esc(s.title)} 새 창</span></a>`;
 }).join("");
 const vote=e.vote;
 const tagText=vote?`<p class="log-figures">${esc(e.agenda)} · 투표 ${people(vote.total)}<br>${voteParts(vote).map(p=>`<span>${p.name} <b>${nm(p.count)}</b></span>`).join("")}</p>`
   :`<p>${narrative(e.body)}</p>`;
 const history=v.events.length>1?"전체 "+v.events.length+"건":"상세";
 return `<article class="log-item">
 <div><div class="log-place">${esc(locationOf(v))} · ${v.time} ${v.label||"소집 공고"}</div>
 <h4><button class="who" data-id="${v.id}" data-action="open">${esc(displayName(v))} ${icon("arrow",15)}</button></h4>
 <div class="log-need">개회 기준 ${esc(quorum(v))}</div></div>
 <div class="log-news">${items&&items[0].e===e?"":`<div class="log-time">${items?"최근 ":""}${tag(v,edition.asOf)}<time>${eventStamp(e)}</time></div>`}
 ${items?revisionView(v,items,sources):tagText+observations(v)}
 <div class="log-refs">${items?"":refs}<button data-action="open" data-id="${v.id}">${history} 보기 ${icon("next",13)}</button></div></div></article>`;
}
export function logSection(edition,changes,rows){
 return `<section id="ledger" class="reel js" aria-labelledby="ledger-name" hidden>
  <div class="deck-head"><h3 id="ledger-name">경과와 결과</h3><button id="log-link">${icon("link",16)}목록 링크</button></div>
  <p class="reel-note">28일 소집 건 · ${stamp(edition.asOf)} KST 확인</p>
  ${editionFilter(changes,hours(rows))}
  <div class="log-filters">
  <div class="searchbox"><label for="log-q" class="sr">경과와 결과에서 학교 검색</label>${icon("search",18)}<input id="log-q" maxlength="72" type="search" autocomplete="off" placeholder="학교·캠퍼스·지역"></div>
  <select id="log-order" aria-label="경과와 결과 정렬"><option value="recent">최근 기록순</option><option value="time">공고 시각순</option><option value="school">학교 이름순</option></select>
  <div role="group" id="log-tabs" aria-label="경과와 결과 필터">${Object.entries(status).map(([k,t])=>`<button data-log="${k}" aria-pressed="${k==="all"}">${t} <b>0</b></button>`).join("")}</div>
  </div>
  <div class="log-meta"><span id="log-n" role="status"></span><button class="return-filter" aria-label="검색 · 경과와 결과 필터로 돌아가기" data-find="log-q">${icon("top",15)}검색</button><button id="log-export" aria-label="기록별 근거 CSV 받기">${icon("download",16)}<span>기록별 근거 </span>CSV</button></div>
  <div id="log-list"></div>
  <div id="log-none" hidden><p>조건에 맞는 기록이 없습니다.</p><button id="log-reset" class="outline">전체 경과 보기</button></div>
  <div class="log-explain"><p>같은 학교의 시각별 인원은 더하지 않습니다. 가결·부결은 해당 안건의 결과입니다. 다른 결론에는 미개회, 취소·연기, 의견 수렴과 의결 없이 종료한 경우가 포함됩니다. 출석만으로 개회를 판단하지 않습니다.</p>
  <button data-action="open" data-id="knut">전날 소집된 의왕의 자정 이후 표결 ${icon("arrow",15)}</button></div>
  <div class="reel-lower"><button id="log-hide">경과 접기 ${icon("top",15)}</button></div>
 </section>`;
}

export function wireLog(model,{jump,copy,writeCsv,interrupt}){
 const $=s=>document.querySelector(s);
 const ledger=$("#ledger"),button=$("#show-log"),query=$("#log-q"),sort=$("#log-order");
 const tabs=[...ledger.querySelectorAll("[data-log]")];
 const when=$("#log-when"),since=$("#log-since"),edited=$("#log-edits"),{changes}=model;
 let filter="all",hits=[],entryMap=null,cut=-1;
 function route(){
   const params=new URLSearchParams();
   if(filter!=="all")params.set("view",filter);
   if(when.value)params.set("when",when.value);
   if(since.value)params.set("since",since.value);
   if(since.value&&edited.checked)params.set("edits","1");
   if(sort.value!=="recent")params.set("sort",sort.value);
   if(query.value.trim())params.set("q",query.value.trim());
   return "#ledger"+(params.size?"?"+params:"");
 }
 function render(){
  cut=cutoff(changes,since.value);
  if(cut<0)edited.checked=false;
  $(".edits-filter").hidden=$(".log-diff-note").hidden=cut<0;
  $(".log-time-note").hidden=!when.value;
  $(".log-diff-note span").hidden=!!when.value;
  const {groups,visible,bySchool}=listing(model.rows,{when:when.value,q:query.value.trim(),order:sort.value,view:filter,changes,cut,edits:edited.checked});
  entryMap=bySchool;
  hits=visible;
  for(const g of groups){
   const b=tabs.find(el=>el.dataset.log===g.id);
   b.setAttribute("aria-pressed",String(filter===g.id));b.querySelector("b").textContent=g.count;
  }
  const count=hits.reduce((n,v)=>n+(entryMap.get(v.id)?.length??v.events.length),0);
  if(cut<0)$("#log-n").textContent="총회 "+hits.length+"건 · 경과 "+count+"건";
  else{
   const selected=hits.flatMap(v=>entryMap.get(v.id));
   const n=selected.filter(t=>t.action==="추가").length;
   $("#log-n").textContent=hits.length+"곳 · 추가 "+n+"건 · 수정 "+(selected.length-n)+"건";
  }
  $("#log-list").innerHTML=hits.map(v=>summary(v,model,entryMap.get(v.id))).join("");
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
 function reset(){
  filter="all";query.value="";sort.value="recent";when.value="";since.value="";edited.checked=false;
 }
 $("#changes-shortcut")?.addEventListener("click",()=>{
   reset();since.value=keyFor(changes.times.at(-2));toggle(true);since.focus({preventScroll:true});
 });
 $("#night-shortcut")?.addEventListener("click",()=>{
   reset();when.value="29";toggle(true);when.focus({preventScroll:true});
 });
 $("#log-reset").onclick=()=>{reset();render();query.focus({preventScroll:true});};
 query.oninput=sort.onchange=when.onchange=since.onchange=edited.onchange=render;
 for(const b of tabs)b.onclick=()=>{filter=b.dataset.log;render();};
 $("#log-link").onclick=()=>copy(model.edition.url+route());
 $("#log-export").onclick=()=>{
  const name=cut<0?"campus-evidence-20261228":"campus-updates-"+since.value.replace(/\D/g,"");
  writeCsv(logCsv(hits,model,entryMap,cut),name+(when.value?"-kst-"+when.value:""));
 };
 return {
  location:()=>ledger.hidden?"":route(),
  hide(){if(!ledger.hidden)toggle(false,false);},
  visit(hash,params){
   if(hash!=="ledger")return false;
   const view=params.get("view"),order=params.get("sort"),baseline=params.get("since");
   const windowKey=params.get("when");
   when.value=[...when.options].some(o=>o.value===windowKey)?windowKey:"";
   since.value=cutoff(changes,baseline)>=0?baseline:"";
   edited.checked=!!since.value&&params.get("edits")==="1";
   filter=Object.hasOwn(status,view)?view:"all";
   sort.value=["time","school"].includes(order)?order:"recent";
   query.value=(params.get("q")||"").slice(0,72);
   toggle(true,false);requestAnimationFrame(()=>jump("ledger"));return true;
  }
 };
}
