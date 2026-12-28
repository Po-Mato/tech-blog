import {displayName,search,mainEvent,decision,stamp} from "./logic.js?v=95768e3d3efb";
import {esc,icon,tag,locationOf} from "./design.js?v=e67d708053a9";
import {eventStamp} from "./history.js?v=055bc6d29820";

// The quick list and the board must return the same campuses. Keep explicit
// names above incidental mentions in a venue. Never collapse two campuses.
export function findCampuses(rows,query,saved=new Set()){
 const match=query.trim();
 const compact=s=>s.toLowerCase().normalize("NFC").replaceAll("대학교","대").replace(/[\s·]/g,"");
 const key=compact(match);
 function rank(v){
   if(!key)return saved.has(v.id)?0:1;
   if([v.name,displayName(v),v.campus].some(s=>compact(s)===key))return 0;
   if(compact(displayName(v)).includes(key))return 1;
   return 2;
 }
 return rows.filter(v=>search(v,match)).sort((a,b)=>rank(a)-rank(b)||displayName(a).localeCompare(displayName(b),"ko"));
}
export function finderPanel(edition,root){
 return `<dialog id="finder" aria-labelledby="finder-title">
  <div class="finder-frame">
   <div class="finder-top">
    <div class="finder-heading"><h2 id="finder-title">학교 찾기</h2>
    <button id="finder-close" aria-label="학교 찾기 닫기">${icon("close",22)}</button></div>
    <label class="finder-field">${icon("search",20)}
     <input type="search" id="finder-query" aria-label="학교·캠퍼스·지역 검색" placeholder="학교명, 초성, 지역 검색" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" autofocus>
    </label>
    <div class="finder-sum"><span id="finder-count" role="status"></span><span>${stamp(edition.asOf)} 기준</span></div>
   </div>
   <div class="finder-results">
    <ul id="finder-list"></ul>
    <p id="finder-none" hidden>이날의 시간표에 일치하는 학교가 없습니다. 학교 이름을 줄이거나 다른 날짜의 기록도 찾아보세요.</p>
   </div>
   <div class="finder-foot">
    <button id="finder-map">${icon("map",17)}지도에서 보기</button>
    <a href="${root}/daily/2026-12-23/#finder" id="finder-more">다른 날짜도 검색 ${icon("arrow",16)}</a>
   </div>
  </div>
 </dialog>`;
}
export function finderItem(v,edition,star){
 const e=mainEvent(v);
 const counts=decision(e)&&e.vote&&!e.review?" · "+e.vote.total.toLocaleString("ko-KR")+"표":"";
 const when=e?eventStamp(e):"12."+v.day+" "+v.time+" "+(v.label||"소집");
 return `<li><a href="#school/${v.id}" data-school="${v.id}">
  <span><strong>${esc(displayName(v))}${star?icon("bookmark",14)+'<span class="sr"> 저장한 학교</span>':""}</strong>
   <small>${esc(locationOf(v))} · ${esc(when)}${counts}</small></span>
  ${tag(v,edition.asOf)}${icon("arrow",14)}
 </a></li>`;
}
export function wireFinder(rows,edition,saved,controls){
 const box=document.getElementById("finder");
 const field=box.querySelector("input");
 const list=box.querySelector("ul");
 const foot=box.querySelector("#finder-more");
 const map=box.querySelector("#finder-map");
 const count=box.querySelector("#finder-count");
 const path=foot.getAttribute("href");
 function fill(){
   const text=field.value.trim();
   const hits=findCampuses(rows,text,saved);
   list.innerHTML=hits.map(v=>finderItem(v,edition,saved.has(v.id))).join("");
   list.parentElement.scrollTop=0;
   count.textContent=(text?"검색 결과 ":"전체 ")+hits.length+"건"+(!text&&saved.size?" · 저장 우선":"");
   box.querySelector("#finder-none").hidden=!!hits.length;
   map.hidden=!hits.length;
   foot.href=text?path+"?"+new URLSearchParams({q:text}):path;
 }
 function close(){
   if(!box.open)return;
   box.close();
   document.body.classList.remove("locked");
   document.getElementById("find-school").focus({preventScroll:true});
 }
 function select(link){
   close();
   controls.show(link.dataset.school);
 }
 document.getElementById("find-school").onclick=()=>{
   controls.interrupt();
   fill();box.showModal();
   document.body.classList.add("locked");
   field.focus({preventScroll:true});field.select();
 };
 box.querySelector("#finder-close").onclick=close;
 box.oncancel=e=>{e.preventDefault();close();};
 box.onclick=e=>{if(e.target===box)close();};
 field.oninput=fill;
 map.onclick=()=>{close();controls.map(field.value.trim());};
 foot.onclick=e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey)close();};
 list.onclick=e=>{
   const link=e.target.closest("a");
   if(!link||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
   e.preventDefault();select(link);
 };
 box.onkeydown=e=>{
   if(e.isComposing||e.keyCode===229||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
   if(e.key==="Escape"){e.preventDefault();close();return;}
   const first=list.querySelector("a"),row=e.target.closest("li"),key=e.key;
   if(!first)return;
   if(e.target===field&&key==="Enter"){
     if(!field.value.trim())return;
     e.preventDefault();
     if(list.children.length===1)select(first);
     else first.focus();
     return;
   }
   if(!["ArrowUp","ArrowDown"].includes(key)||(!row&&e.target!==field))return;
   e.preventDefault();
   const child=key==="ArrowDown"?row?.nextElementSibling:row?.previousElementSibling;
   if(!row)(key==="ArrowDown"?first:list.lastElementChild.querySelector("a")).focus();
   else if(child)child.querySelector("a").focus();
   else if(key==="ArrowUp")field.focus();
 };
 return {close};
}
