// Readers can compare published snapshots without storing reading activity.
import {stageTitle,displayName,sig,eventSource} from "./logic.js?v=95768e3d3efb";
import {eventStamp} from "./history.js?v=055bc6d29820";
import {esc,icon,ballots,narrative,privateSource} from "./design.js?v=e67d708053a9";
export const keyFor=stamp=>stamp.replace(" ","-");
export const cutoff=(changes,key)=>changes.times.slice(0,-1).findIndex(v=>keyFor(v)===key);

export function changedItems(row,changes,cut,edits=false){
 if(cut<0||cut>=changes.times.length-1||row.day!==28)return [];
 return row.events.flatMap((e,index)=>{
   const [first,last]=changes.marks[row.id][index];
   if(last<=cut||edits&&first>cut)return [];
   return [{e,action:first>cut?"추가":"수정",at:changes.times[last],first:changes.times[first]}];
 }).reverse().sort((a,b)=>b.at.localeCompare(a.at));
}
export function highlights(changes){
 const cut=changes.times.length-2;
 const schools=Object.values(changes.marks).filter(rows=>rows.some(([,i])=>i>cut)).length;
 if(cut<0||!schools)return "";
 return `<button id="changes-shortcut" class="js" aria-controls="ledger">${sig(changes.times[cut])} 판 이후 ${schools}곳의 새 기록 ${icon("next",14)}</button>`;
}
export function editionFilter(changes,times){
 const available=changes.times.slice(0,-1);
 return `<div class="log-since">
 <div><label for="log-when">기록 시각</label>
 <select id="log-when"><option value="">모든 시각</option>
 ${times.map(([k,t])=>`<option value="${k}">${t}</option>`).join("")}</select></div>
 <div><label for="log-since">공개판 비교</label>
 <select id="log-since"><option value="">전체 경과</option>
 ${available.reverse().map(time=>`<option value="${keyFor(time)}">${sig(time)} 판 이후</option>`).join("")}</select></div>
 <label class="edits-filter" hidden><input type="checkbox" id="log-edits">수정된 기록만</label>
 </div>
 <p class="log-time-note" hidden>보도·게시와 화면 확인 시각도 포함합니다. 학교 분류는 최신 상태 기준입니다.</p>
 <p class="log-diff-note" hidden>선택한 판 이후 반영한 과거 기록도 포함합니다.<span> 학교 분류는 최신 상태 기준입니다.</span></p>`;
}
export function revisionView(v,items,sources){
 const line=({e,action,at})=>`<li>
 <div class="entry-kind">${action?`<b class="${action==="추가"?"new-row":"edited-row"}">${action}</b>`:""}
 <time>${eventStamp(e)}</time> <strong>${stageTitle(e)}</strong></div>
 <p>${narrative(e.body)}</p>${e.vote?ballots(e.vote):""}
 <div class="log-refs">${e.refs.map(key=>{
  const s=eventSource(sources,key,e);
  if(s.privateAt)return privateSource(s);
  return `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${esc(s.title)}">${esc(s.by)} ${icon("out",13)}<span class="sr">${esc(s.title)} 새 창</span></a>`;
 }).join("")}${at?`<small>${sig(at)} 판 반영</small>`:""}</div>
 </li>`;
 const [top,...more]=items;
 return `<ol class="diff-entries">${line(top)}</ol>${more.length?`<details class="earlier-diff"><summary>${esc(displayName(v))} ${top.action?"변경":"기록"} ${more.length}건 더 보기 ${icon("down",16)}</summary><ol class="diff-entries">${more.map(line).join("")}</ol></details>`:""}`;
}
