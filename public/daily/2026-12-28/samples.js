// A plotted measurement must have one known basis, a time of collection and
// an unambiguous value. Keep screens and news reports on the record as text.
import {moment,nm,people,sig,stamp,countLabel,stageTitle,displayName,eventSource,csvSource} from "./logic.js?v=7f0154c84a4b";
import {eventStamp} from "./history.js?v=1f40d448bc13";
import {icon,esc,narrative,sourceList} from "./design.js?v=e315a58ba0ec";

const allow=new Set(["재석","출석","참석","입회","현장","참여","입장"]);
const basis=e=>e.basis||"출석";
function limits(v,e){
 const labels=[];
 if(e.observed)labels.push("화면 확인 시각");
 if(e.report)labels.push("보도·게시 시각");
 if(e.approx)labels.push("대략적인 시각");
 if(e.estimated)labels.push("추산 인원");
 if(e.date.length!==8)labels.push("시각 미확인");
 if(e.noScale||!allow.has(basis(e)))labels.push("집계 방식 별도");
 if(v.disputed)labels.push("공고·현장 기준 차이");
 if(v.colleges)labels.push("단과대 기준 병행");
 if(v.proxy)labels.push("위임장 기준 별도");
 if(e.vote)labels.push("투표 집계 병기");
 return labels;
}
export function attendance(v){
 // Use the ordinal within a school and its printed timestamp, as in the edition archive.
 const seen=new Map(),columns=new Map(),points=[],other=[];
 if(v.day!==28)return {points,groups:[]};
 for(const e of v.events){
  const seq=1+(seen.get(e.date)||0);
  seen.set(e.date,seq);
  if(!Number.isSafeInteger(e.attendance)||e.attendance<0)continue;
  const key=e.date.replace(" ","-")+(seq>1?"."+seq:"");
  const p={key,e,n:e.attendance,t:moment(e.date),basis:basis(e),limits:limits(v,e)};
  points.push(p);
  if(p.limits.length){other.push(p);continue;}
  if(!columns.has(p.basis))columns.set(p.basis,[]);
  columns.get(p.basis).push(p);
 }
 const groups=[];
 for(const [name,list] of columns){
  const times=new Set(list.map(p=>p.t));
  const unique=[];
  for(const p of list){
   if(times.size!==list.length&&list.some(q=>q!==p&&q.t===p.t)){
    p.limits.push("같은 시각 복수 집계");other.push(p);
   }else unique.push(p);
  }
  if(unique.length>1)groups.push({name,points:unique,scaled:true});
  else for(const p of unique){p.limits.push("같은 기준 1건");other.push(p);}
 }
 groups.sort((a,b)=>b.points.length-a.points.length);
 if(other.length)groups.push({name:groups.length?"별도 기록":"인원 기록",points:other.sort((a,b)=>a.t-b.t),scaled:false});
 return {groups,points};
}
export function traceData(rows){
 return rows.filter(v=>v.day===28).map(v=>({id:v.id,v,name:displayName(v),...attendance(v)}))
  .filter(d=>d.points.length).sort((a,b)=>a.name.localeCompare(b.name,"ko"));
}
export function traceState(all,id,key,pin){
 const item=all.find(v=>v.id===id)||all.find(v=>v.id==="yeungnam")||all[0];
 if(!item)return null;
 const group=item.groups.find(g=>g.points.some(p=>p.key===key))||item.groups[0];
 const index=group.points.findIndex(p=>p.key===key);
 const fixed=group.scaled?group.points.find(p=>p.key===pin):undefined;
 return {item,group,index:index<0?group.points.length-1:index,fixed};
}
export function plotSamples(group){
 if(!group.scaled)return null;
 const {points}=group,start=points[0].t,span=points.at(-1).t-start;
 const peak=Math.max(1,...points.map(p=>p.n));
 const step=10**Math.floor(Math.log10(peak));
 const ceiling=Math.ceil(Math.ceil(peak*4/step)*step/4);
 const xy=points.map(p=>({x:100*(p.t-start)/span,y:100*p.n/ceiling}));
 return {xy,ceiling,span};
}
export function traceHash(item,p,fixed){
 const params=new URLSearchParams({at:p.key});
 if(fixed)params.set("from",fixed.key);
 return "#attendance/"+item.id+"?"+params;
}
export function separation(group,current,fixed){
 if(!group.scaled||!fixed||fixed===current||!group.points.includes(current)||!group.points.includes(fixed))return null;
 const [from,to]=fixed.t<current.t?[fixed,current]:[current,fixed];
 return {from,to,minutes:to.t-from.t,change:to.n-from.n};
}
export function traceCsv(item,{edition,sources}){
 const headings=["대학","캠퍼스","소집일","시각 표시 KST","집계 기준","인원","인원 추산","그래프 구분","표시 근거","단계","기록","원문","기록 링크","판 확인 KST"];
 return [headings,...item.points.map(p=>{
  const {e}=p;
  return [item.v.name,item.v.campus,"2026-12-28",eventStamp(e),p.basis,p.n,e.estimated?"추산":"",
    p.limits.length?"별도 기록":p.basis,p.limits.join(" · "),stageTitle(e),e.body,
    e.refs.map(id=>csvSource(eventSource(sources,id,e))).join(" "),edition.url+traceHash(item,p),edition.asOf];
 })];
}


export function traceLaunch(rows){
 const all=traceData(rows);
 if(!all.length)return "";
 return `<a id="show-attendance" href="#attendance" class="js" aria-expanded="false" aria-controls="attendance">${icon("clock",19)}<b>학교별 인원 변화</b><span>${all.length}곳 · 시각별 출처</span>${icon("next",16)}</a>`;
}
export function traceSection({rows,edition}){
 const all=traceData(rows);
 if(!all.length)return "";
 const n=all.reduce((a,g)=>a+g.points.length,0);
 return `<section class="js" id="attendance" aria-labelledby="trace-title" hidden>
 <div class="trace-header">
 <div><div class="ink-label">학교별 인원 기록</div><h2 id="trace-title">몇 명이 모였을까</h2></div>
 <div class="trace-actions"><button id="trace-link">${icon("link",16)}시점 링크</button><button id="trace-csv">${icon("down",16)}이 학교 CSV</button>
 <button id="trace-hide" aria-label="인원 기록 닫기">${icon("close",18)}</button></div>
 </div>
 <p class="trace-meta"><span>28일 소집 ${rows.filter(v=>v.day===28).length}곳 중 ${all.length}곳 · 인원 기록 ${nm(n)}건</span> <span>${stamp(edition.asOf)} KST 확인</span></p>
 <div class="trace-pick">
 <label><span class="sr">학교·캠퍼스별 인원 기록</span><select id="trace-school">
 ${all.map(v=>`<option value="${v.id}">${esc(v.name)} · ${v.points.length}건</option>`).join("")}</select></label>
 <div id="trace-groups" role="group" aria-label="집계 기준"></div>
 </div>
 <div class="trace-split">
  <div class="trace-chart">
   <div id="trace-plot" aria-hidden="true"></div>
   <div id="trace-controls">
    <button id="trace-prev" aria-label="이전 시점">${icon("prev",18)}</button>
    <label><span class="sr">인원 기록 시점</span><input id="trace-step" type="range" min="1" step="1" aria-describedby="trace-rule"></label>
    <span id="trace-page"></span>
    <button id="trace-next" aria-label="다음 시점">${icon("next",18)}</button>
   </div>
   <div id="trace-pair" hidden><button id="trace-pin" aria-pressed="false">비교점 고정</button><div id="trace-interval" role="status"></div></div>
   <p id="trace-rule"></p>
  </div>
  <div class="trace-focus">
   <h3 id="trace-stat" aria-live="polite" aria-atomic="true"></h3>
   <div id="trace-source"></div>
   <button id="trace-detail" data-action="open">학교 기록 전체 보기 ${icon("out",15)}</button>
  </div>
 </div>
 <details id="trace-table"><summary>모든 인원 기록 <span id="trace-count"></span>${icon("down",15)}</summary>
 <p>시각을 누르면 위에서 해당 출처를 볼 수 있습니다. 같은 날에도 집계 대상이 달라질 수 있습니다.</p>
 <table><caption class="sr">선택한 학교 인원 기록과 집계 기준</caption><thead><tr><th scope="col">시각</th><th scope="col">구분</th><th scope="col">인원</th><th scope="col">기준·시점</th></tr></thead><tbody></tbody></table>
 </details>
 </section>`;
}


function heading(p){
 return `<span>${esc(eventStamp(p.e))}</span>
 <strong>${esc(p.basis)} <b>${nm(p.n)}</b>명${p.e.estimated?" 안팎":""}</strong>`;
}
// Exact time along x, numeric value above zero along y. Only dots at known
// instants are drawn. The second presentation is a text list, with no scale.
function plotMarkup(group,plot){
 const {points}=group;
 if(plot){
  const {ceiling,xy}=plot;
  const marks=xy.map(({x,y},i)=>
   `<i data-mark="${i}" style="left:${x}%;height:${y}%"></i>`).join("");
  const first=points[0],last=points.at(-1),overnight=first.e.date.slice(0,2)!==last.e.date.slice(0,2);
  const midnight=overnight?(moment("29 00:00")-first.t)*100/plot.span:0;
  return `<div class="trace-scale"><span>${people(ceiling)}</span><span>0명</span></div>
   <div class="trace-axis">${overnight?`<i class="trace-midnight" style="left:${midnight}%"></i>`:""}${marks}
   <span class="trace-start">${sig(first.e.date)}</span><span class="trace-end">${sig(last.e.date)}</span></div>`;
 }
 return `<div class="trace-list">${points.map(({e},i)=>`<div data-mark="${i}"><time>${esc(eventStamp(e))}</time>
 <span>${esc(countLabel(e))}</span></div>`).join("")}</div>`;
}
function tableMarkup({points}){
 return points.map(p=>`<tr data-at="${p.key}">
  <th scope="row"><button data-pick="${p.key}" aria-label="${esc(eventStamp(p.e)+" "+countLabel(p.e)+" 근거 열기")}">${sig(p.e.date)}</button></th>
  <td>${esc(p.basis)}</td><td>${p.e.estimated?"약 ":""}${people(p.n)}</td>
  <td>${p.limits.join(" · ")||"집계 시각"}</td></tr>`).join("");
}

export function wireTrace(model,{jump,copy,interrupt,writeCsv}){
 const $=s=>document.querySelector(s);
 const box=$("#attendance"),launch=$("#show-attendance");
 if(!box)return {visit:()=>false,hide(){},location:()=>"",open(){}};
 const picker=$("#trace-school"),filters=$("#trace-groups"),plot=$("#trace-plot");
 const pin=$("#trace-pin"),pair=$("#trace-pair");
 const slider=$("#trace-step"),controls=$("#trace-controls"),table=$("#trace-table");
 const all=traceData(model.rows);
 let active=null,marks=[],scale=null;
 function hash(){
  return traceHash(active.item,active.group.points[active.index],active.fixed);
 }
 function select(k){
  const {item,group}=active;
  const last=group.points.length-1;
  const index=active.index=Math.min(last,Math.max(0,k));
  const p=group.points[index],e=p.e;
  slider.value=String(index+1);
  slider.setAttribute("aria-valuetext",eventStamp(e)+" "+countLabel(e));
  $("#trace-page").textContent=(index+1)+" / "+(last+1);
  $("#trace-prev").disabled=index===0;$("#trace-next").disabled=index===last;
  const {fixed}=active;
  const start=Math.max(0,Math.min(index-1,marks.length-3));
  for(const [i,mark] of marks.entries()){
   mark.classList.toggle("on",i===index);
   mark.classList.toggle("pinned",fixed===group.points[i]&&i!==index);
   if(!scale)mark.hidden=i<start||i>=start+3;
  }
  pair.hidden=!scale;
  if(scale){
   const d=separation(group,p,fixed);
   pin.setAttribute("aria-pressed",String(!!fixed));
   pin.textContent=fixed?"고정 해제":"비교점 고정";
   const note=$("#trace-interval");
   if(!fixed)note.textContent="한 시점을 고정한 뒤 다른 점을 골라 보세요.";
   else if(!d)note.textContent=sig(p.e.date)+" · "+people(p.n)+" 고정";
   else{
    const clock=x=>d.from.e.date.slice(0,2)===d.to.e.date.slice(0,2)?x.e.date.slice(-5):sig(x.e.date);
    const when=d.minutes<60?d.minutes+"분":Math.floor(d.minutes/60)+"시간"+(d.minutes%60?" "+d.minutes%60+"분":"");
    const delta=d.change===0?"변동 없음":people(Math.abs(d.change))+(d.change>0?" 증가":" 감소");
    note.innerHTML=`<span>${clock(d.from)} ${people(d.from.n)}</span> → <span>${clock(d.to)} ${people(d.to.n)}</span> <strong>${when} 사이 ${delta}</strong>`;
   }
  }
  $("#trace-stat").innerHTML=heading(p);
  $("#trace-source").innerHTML=`<p class="trace-notes">${stageTitle(e)}${p.limits.length?" · "+p.limits.join(" · "):""}</p>
    <p>${narrative(e.body)}</p>${sourceList(e.refs,model.sources,e)}`;
  for(const tr of table.querySelectorAll("[data-at]")){
   const current=tr.dataset.at===p.key;
   tr.classList.toggle("on",current);
   if(current)tr.querySelector("button").setAttribute("aria-current","true");
   else tr.querySelector("button").removeAttribute("aria-current");
  }
  if(location.hash!==hash())history.replaceState(null,"",hash());
 }
 function paint(state){
  const {item,group}=state;
  if(item!==active?.item){
   picker.value=item.id;
   $("#trace-detail").dataset.id=item.id;
   filters.innerHTML=item.groups.map((g,i)=>`<button data-band="${i}">${esc(g.name)} <b>${g.points.length}</b></button>`).join("");
   table.querySelector("tbody").innerHTML=tableMarkup(item);
   $("#trace-count").textContent=item.points.length+"건";
   table.open=false;
  }
  active=state;
  for(const b of filters.children)b.setAttribute("aria-pressed",String(item.groups[+b.dataset.band]===group));
  scale=plotSamples(group);
  plot.className=scale?"trace-scaled":"trace-plain";
  plot.innerHTML=plotMarkup(group,scale);
  marks=[...plot.querySelectorAll("[data-mark]")];
  controls.hidden=group.points.length<2;
  slider.max=String(group.points.length);
  $("#trace-rule").textContent=scale?"가로는 시간, 세로는 "+group.name+" 인원입니다. "+(plot.querySelector(".trace-midnight")?"점선은 자정입니다. ":"")+"막대 사이의 인원은 알 수 없습니다.":
    "집계 조건이 다르거나 한 번만 확인된 수치입니다. "+(group.points.length>3?"선택한 기록을 포함해 세 건씩 표시합니다.":"");
  select(state.index);
 }
 function open(id,key,fixed){
  interrupt();
  launch.setAttribute("aria-expanded","true");
  box.hidden=false;
  paint(traceState(all,id,key,fixed));
  requestAnimationFrame(()=>{if(!box.hidden){jump("attendance");picker.focus({preventScroll:true});}});
 }
 function hide(){
  if(box.hidden)return;
  launch.setAttribute("aria-expanded","false");
  box.hidden=true;
  if(location.hash.startsWith("#attendance"))history.replaceState(null,"","#report");
 }
 launch.onclick=e=>{
  if(!box.hidden){e.preventDefault();hide();}
 };
 $("#trace-hide").onclick=()=>{hide();jump("show-attendance");launch.focus({preventScroll:true});};
 picker.onchange=()=>paint(traceState(all,picker.value));
 filters.onclick=e=>{
  const el=e.target.closest("button[data-band]");if(!el)return;
  const group=active.item.groups[+el.dataset.band];
  if(group!==active.group)paint({item:active.item,group,index:group.points.length-1});
 };
 plot.onclick=e=>{
  if(!scale){
   const m=e.target.closest("[data-mark]");
   if(m)select(+m.dataset.mark);
   return;
  }
  const rect=plot.querySelector(".trace-axis").getBoundingClientRect();
  const x=e.clientX-rect.left,y=rect.bottom-e.clientY;
  const dist=scale.xy.map(m=>Math.hypot(x-m.x*rect.width/100,y-m.y*rect.height/100));
  select(dist.indexOf(Math.min(...dist)));
 };
 pin.onclick=()=>{
  active.fixed=active.fixed?undefined:active.group.points[active.index];
  select(active.index);
 };
 $("#trace-prev").onclick=()=>select(active.index-1);
 $("#trace-next").onclick=()=>select(active.index+1);
 slider.oninput=()=>select(Number(slider.value)-1);
 $("#trace-link").onclick=()=>copy(model.edition.url+hash());
 $("#trace-csv").onclick=()=>writeCsv(traceCsv(active.item,model),"campus-attendance-20261228-"+active.item.id);
 table.onclick=e=>{
  const hit=e.target.closest("[data-pick]");if(!hit)return;
  paint(traceState(all,active.item.id,hit.dataset.pick,active.fixed?.key));
  jump("attendance");
  (controls.hidden?picker:slider).focus({preventScroll:true});
 };
 return {hide,open,location:()=>box.hidden?"":hash(),visit(part,params){
  if(part!=="attendance"&&!part.startsWith("attendance/")){hide();return false;}
  open(part.split("/")[1],params.get("at"),params.get("from"));
  return true;
 }};
}
