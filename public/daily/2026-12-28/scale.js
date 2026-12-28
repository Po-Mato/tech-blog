import {decision,displayName,voteParts,voteShare,nm,stamp,stages,csvSource,eventSource} from "./logic.js?v=47810760375a";
import {eventStamp} from "./history.js?v=9b6d66588014";
import {esc,icon,sourceList,narrative} from "./design.js?v=dc746c51ce91";

// Match the agenda order, including meetings whose principal motion was
// not item one. Only confirmed ballots with a sourced reference can be shown.
export const scaleNo=(r,e)=>e.motionNo??(e.stage==="follow"?2:r.agenda?.primary||1);
export const canScale=(r,e)=>!!(decision(e)&&!e.review&&e.vote&&r.roll&&
 Number.isSafeInteger(r.roll.n)&&r.roll.n>=e.vote.total&&e.vote.total>0&&r.roll.ref);
export function scaleRows(rows){
 return rows.filter(r=>r.roll).map(r=>{
   const items=r.events.filter(e=>canScale(r,e)).sort((a,b)=>scaleNo(r,a)-scaleNo(r,b));
   return {row:r,items};
 }).filter(g=>g.items.length).sort((a,b)=>b.row.day-a.row.day||displayName(a.row).localeCompare(displayName(b.row),"ko"));
}
export function scaleKey(r,e,part="yes"){
 const p=new URLSearchParams({n:String(scaleNo(r,e))});if(part!=="yes")p.set("part",part);
 return "#scale/"+r.id+"?"+p;
}
export function scalePrompt(row,e){
 if(!canScale(row,e))return "";
 return `<a class="js scale-open" aria-haspopup="dialog" href="${scaleKey(row,e)}"><span class="sr">${esc(displayName(row))} ${scaleNo(row,e)}번 </span>${esc(row.roll.name)} ${nm(row.roll.n)}명과 비교 ${icon("arrow",14)}</a>`;
}
export function scaleChoice(groups,id,n,part){
 const group=groups.find(g=>g.row.id===id)||groups.find(g=>g.row.id==="ginue")||groups[0];
 if(!group)return;
 const {row:r,items}=group;
 const found=items.find(e=>String(scaleNo(r,e))===String(n));
 const e=found||items[0],parts=voteParts(e.vote),v=e.vote.total;
 const selected=parts.find(p=>p.key===part)||parts.find(p=>p.key==="yes")||parts[0];
 const b=r.roll.n;
 return {group,r,e,parts,selected,route:scaleKey(r,e,selected.key),
   scale:voteShare(v,b),ofBallots:voteShare(selected.count,v),ofBase:voteShare(selected.count,b)};
}

const percent=(n,b)=>Number((n*100/b).toFixed(4));
export function scaleCsv(groups,model){
 const labels=["학교","캠퍼스","소집일","안건 순서","의결 안건","결과","기준 인원 구분","기준 인원","인원 출처 설명","총투표수","기준 인원 대비 투표수(%)","표 구분","표수","총투표수 대비(%)","기준 인원 대비(%)","인원 근거","표결 근거","비교 링크","확인 시각 KST","해석"];
 return [labels,...groups.flatMap(({row:r,items})=>items.flatMap(e=>{
   const {n,name,note,ref}=r.roll;
   return voteParts(e.vote).map(p=>[r.name,r.campus,"2026-12-"+r.day,scaleNo(r,e),e.agenda,stages[decision(e)],
    name,n,note,e.vote.total,percent(e.vote.total,n),p.name,p.count,percent(p.count,e.vote.total),percent(p.count,n),
    model.sources[ref].url,e.refs.map(k=>csvSource(eventSource(model.sources,k,e))).join(" "),
    model.edition.url+scaleKey(r,e,p.key),model.edition.asOf,"공고·보도에 적힌 인원과의 수치 비교입니다. 전체 의견이나 최종 선거인 명부 기준의 투표율로 해석할 수 없습니다."]);
 }))];
}
function scopeText({r,e,scale}){
 return `${displayName(r)} · ${r.roll.name} ${nm(r.roll.n)}명에 대한 투표수 ${nm(e.vote.total)}표의 비율은 ${scale}입니다.`;
}
const tone={yes:"#166052",no:"#994618",abstain:"#9a8055",invalid:"#5d5878",abstainInvalid:"#856037",unknown:"#637080",other:"#5d6470"};
function picture({r,e,parts,selected,scale,ofBallots,ofBase}){
 const b=r.roll.n,v=e.vote.total;
 const bars=length=>{
   let x=0;
   return parts.map(({key,count})=>{
     const w=count*100/length;
     const html=`<i style="left:${x}%;width:${w}%;background:${tone[key]}" class="${key===selected.key?"hot":"off"}"></i>`;
     x+=w;return html;
   }).join("");
 };
 const length=v*100/b;
 return `<section class="scale-graph" aria-label="인원과 표수 비교">
   <div class="scale-name"><span>${esc(r.roll.name)}</span><b>${nm(b)}명</b></div>
   <div class="scale-frame">
    <div class="scale-length">총투표 ${nm(v)}표 <b>${scale}</b></div>
    <div class="scale-upper" aria-hidden="true">${bars(b)}</div>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
     <path fill="#e2e8df" d="M0 0H${length}L100 100H0Z"/>
     <path fill="none" stroke="#69867a" vector-effect="non-scaling-stroke" stroke-width="1.2" stroke-dasharray="4 3" d="M0 0V100 M${length} 0L100 100"/>
    </svg>
    <div class="scale-lower" aria-hidden="true">${bars(v)}</div>
   </div>
   <div class="scale-under"><span>투표 구간 확대</span><b>${nm(v)}표</b></div>
   <div class="scale-spot" aria-live="polite" aria-atomic="true">
    <h4><i aria-hidden="true" style="background:${tone[selected.key]}"></i>${esc(selected.name)} <b>${nm(selected.count)}표</b></h4>
    <div><span>투표 ${nm(v)}표 중</span><strong>${ofBallots}</strong></div>
    <div><span>${esc(r.roll.name)} ${nm(b)}명 대비</span><strong>${ofBase}</strong></div>
   </div>
 </section>`;
}
function partsList({r,e,parts,selected}){
 return `<div class="scale-list">
  <p>항목을 눌러 같은 표수를 두 기준으로 비교하세요.</p>
  <div class="scale-columns" aria-hidden="true"><span>구분</span><span>표수</span><span>투표수 중</span><span>인원 대비</span></div>
  <div role="group" aria-label="표 구분">
  ${parts.map(p=>`<button data-part="${p.key}" aria-pressed="${selected.key===p.key}"><span><i style="background:${tone[p.key]}" aria-hidden="true"></i>${esc(p.name)}</span><span>${nm(p.count)}표</span><span><span class="sr">투표수 중 </span>${voteShare(p.count,e.vote.total)}</span><span><span class="sr">기준 인원 대비 </span>${voteShare(p.count,r.roll.n)}</span></button>`).join("")}
  </div>
 </div>`;
}
const tally=g=>g.reduce((n,v)=>n+v.items.length,0);
export function scaleLead(rows){
 const groups=scaleRows(rows),today=groups.filter(g=>g.row.day===28);
 if(!today.length)return "";
 return `<div class="scale-lead js">
  <a href="#scale" aria-haspopup="dialog">${icon("compare",21)}<span><strong>찬성률은 어떻게 계산했을까?</strong>
   <small>28일 소집 ${today.length}곳 · ${tally(today)}개 안건과 전날 의왕의 표결</small></span>${icon("arrow",17)}</a>
 </div>`;
}
const controls=(groups,{r,e,group})=>{
 const options=day=>groups.filter(g=>g.row.day===day).map(({row})=>
  `<option value="${row.id}"${r===row?" selected":""}>${esc(displayName(row))}</option>`).join("");
 return `<div class="scale-filters">
   <div class="scale-school"><button aria-label="이전 학교" data-scale="prev">${icon("prev",17)}</button>
   <select id="scale-school" aria-label="대학과 캠퍼스"><optgroup label="28일 소집">${options(28)}</optgroup><optgroup label="27일 소집">${options(27)}</optgroup></select>
   <button aria-label="다음 학교" data-scale="next">${icon("next",17)}</button></div>
   <div class="scale-motions" role="group" aria-label="안건 순서">
    ${group.items.map(a=>`<button data-scale-no="${scaleNo(r,a)}" aria-pressed="${a===e}">${scaleNo(r,a)}호</button>`).join("")}
   </div>
 </div>`;
};
export function scaleView(groups,choice,{sources,edition}){
 const {r,e}=choice;
 const withheld=r.events.filter(a=>decision(a)&&!canScale(r,a));
 const counts=groups.filter(g=>g.row.day===28);
 return `<div class="scale-rail">
   <div><small>총회 시계 · 12.${r.day} 소집</small><h2 id="scale-title">투표수를 읽는 두 기준</h2></div>
   <button data-scale="close" aria-label="두 기준 비교 닫기" autofocus>${icon("close",22)}</button>
  </div>
  <div class="scale-body">
   ${choice.fallback?`<p class="scale-alert" role="status">${esc(choice.fallback)}</p>`:""}
   ${controls(groups,choice)}
   <div class="scale-agenda"><h3>${esc(e.agenda)}</h3><div>${eventStamp(e)} · ${stages[decision(e)]}</div></div>
   <div class="scale-compare">${picture(choice)}
    <div class="scale-right">${partsList(choice)}
     <p class="scale-context"><b>인원 기준</b> ${narrative(r.roll.note)}</p>
    </div>
   </div>
   <p class="scale-warning"><strong>${narrative(scopeText(choice))}</strong>
    인원은 공고·보도에 나온 수입니다. 표결 당시의 전체 유권자와 다를 수 있습니다. 투표하지 않은 사람의 의견은 알 수 없습니다.</p>
   ${withheld.length?`<p class="scale-missing">${withheld.map(a=>esc(a.agenda)+" · "+(a.review?"표수 대조 중":"표수 미확인")).join("<br>")}<br>이 안건은 비율 계산에서 제외했습니다.</p>`:""}
   <details class="scale-proof">
    <summary>인원과 표결 출처 보기 ${icon("down",17)}</summary>
    <h4>${esc(r.roll.name)} ${nm(r.roll.n)}명</h4>${sourceList([r.roll.ref],sources)}
    <h4>투표 ${nm(e.vote.total)}표</h4>
    <p>${narrative(e.body)}</p>${sourceList(e.refs,sources,e)}
   </details>
   <div class="scale-footer">
    <button data-scale="copy">${icon("link",15)}비교 링크</button>
    <button data-scale="csv" aria-label="${esc(displayName(r))} 비교 CSV 받기">${icon("download",15)}비교 CSV</button>
    <button data-scale="full">학교 기록 ${icon("arrow",15)}</button>
   </div>
   <p class="scale-credit">${stamp(edition.asOf)} KST · 28일 소집 ${counts.length}곳 ${tally(counts)}건과 27일 소집 의왕의 표결을 실었습니다. 소수 첫째 자리까지 반올림합니다. 한 학교에서 여러 안건에 투표할 수 있어 안건별 표수는 합산하지 않습니다.</p>
   <div class="sr" role="status">${esc(scopeText(choice))} ${scaleNo(r,e)}호를 표시합니다.</div>
  </div>`;
}

export function wireScale(model,{copy,writeCsv,show,interrupt,fallback}){
 const groups=scaleRows(model.rows),d=document.createElement("dialog");
 d.id="vote-scale";d.setAttribute("aria-labelledby","scale-title");
 const content=document.createElement("div");d.append(content);document.body.append(d);
 let current,entry;
 function restore(hash){
   if(hash==="scale"||hash.startsWith("scale/")||hash.startsWith("school/"))return false;
   if(!entry||location.hash!==entry.hash||!entry.link.isConnected||!entry.link.getClientRects().length){
     entry=null;
     return false;
   }
   // Avoid rebuilding the open evidence row, which would lose the keyboard
   // focus, search and reading position when returning via a school panel.
   entry.link.focus({preventScroll:true});
   const top=entry.top;
   requestAnimationFrame(()=>{if(entry&&entry.hash===location.hash)window.scrollTo(0,top);});
   return true;
 }
 function hide(){if(d.open)d.close();}
 function close(){
   hide();
   if(history.state?.scale)history.back();
   else fallback();
 }
 function draw(next,focus,write=true){
   if(!next)return;
   current=next;
   if(write)history.replaceState(history.state,"",next.route);
   content.innerHTML=scaleView(groups,next,model);
   if(!d.open)d.showModal();
   d.scrollTop=0;
   content.querySelector(focus||'[data-scale="close"]')?.focus({preventScroll:true});
 }
 function choose(id,n,part,focus){
   draw(scaleChoice(groups,id,n,part),focus);
 }
 function visit(hash,params){
   if(hash!=="scale"&&!hash.startsWith("scale/"))return false;
   interrupt();
   const next=scaleChoice(groups,hash.split("/")[1],params.get("n"),params.get("part"));
   if(next&&hash!=="scale"&&next.route!==location.hash){
     const asked=hash.split("/")[1];
     if(asked!==next.r.id||params.has("n")&&params.get("n")!==String(scaleNo(next.r,next.e))||params.has("part")&&params.get("part")!==next.selected.key){
       next.fallback="요청한 조합에는 비교할 수치가 없습니다. "+displayName(next.r)+" "+scaleNo(next.r,next.e)+"호의 "+next.selected.name+" 수치를 표시합니다.";
     }
   }
   draw(next,"",false);
   return !!next;
 }
 document.addEventListener("click",e=>{
   const el=e.target.closest("a.scale-open,.scale-lead a");
   if(!el||e.metaKey||e.altKey||e.ctrlKey||e.shiftKey||e.button!==0)return;
   const [hash,search=""]=el.hash.slice(1).split("?");
   e.preventDefault();
   // Retain the search filter and precise scroll position on the page below.
   entry={hash:location.hash,link:el,top:window.scrollY};
   history.pushState({scale:true},"",el.hash);
   if(visit(hash,new URLSearchParams(search)))history.replaceState(history.state,"",current.route);
 });
 d.addEventListener("cancel",e=>{e.preventDefault();close();});
 d.addEventListener("change",e=>{
   if(e.target.id==="scale-school")choose(e.target.value,null,"yes","#scale-school");
 });
 d.addEventListener("click",e=>{
   if(e.target===d){close();return;}
   const b=e.target.closest("button");if(!b||!current)return;
   const {scale,scaleNo:n,part}=b.dataset;
   const {group,r,e:motion}=current;
   if(scale==="close"){close();return;}
   if(scale==="copy"){copy(model.edition.url+current.route);return;}
   if(scale==="csv"){
     writeCsv(scaleCsv([group],model),"campus-votes-"+r.id+"-202612"+r.day);return;
   }
   if(scale==="full"){history.replaceState(history.state,"",current.route);hide();show(r.id);return;}
   if(scale==="prev"||scale==="next"){
     const i=groups.indexOf(group)+(scale==="prev"?-1:1);
     const hit=groups[(i+groups.length)%groups.length];
     choose(hit.row.id,null,"yes",'[data-scale="'+scale+'"]');return;
   }
   if(n){choose(r.id,n,current.selected.key,'[data-scale-no="'+n+'"]');return;}
   if(part){
     const next=scaleChoice(groups,r.id,scaleNo(r,motion),part);
     // Preserve focus, scroll, and expanded evidence while exploring a row.
     const pane=content.querySelector(".scale-graph");
     const template=document.createElement("template");
     template.innerHTML=picture(next);
     pane.querySelector(".scale-frame").replaceWith(template.content.querySelector(".scale-frame"));
     pane.querySelector(".scale-spot").innerHTML=template.content.querySelector(".scale-spot").innerHTML;
     for(const button of content.querySelectorAll("[data-part]"))button.setAttribute("aria-pressed",String(button===b));
     content.querySelector(".scale-alert")?.remove();
     current=next;history.replaceState(history.state,"",next.route);
   }
 });
 return {visit,hide,restore,location:()=>d.open?current?.route||"":""};
}
