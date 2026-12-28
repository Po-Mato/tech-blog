// Readers can compare published snapshots without storing reading activity.
import {stageTitle,displayName,sig,eventSource} from "./logic.js?v=abe882f18d83";
import {eventStamp} from "./history.js?v=f22bdb0b30ab";
import {esc,icon,ballots,narrative,privateSource} from "./design.js?v=4786b5641399";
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
export function editionFilter(changes){
 const available=changes.times.slice(0,-1);
 return `<div class="log-since">
 <label for="log-since">공개판 비교</label>
 <select id="log-since"><option value="">전체 경과</option>
 ${available.reverse().map(time=>`<option value="${keyFor(time)}">${sig(time)} 판 이후</option>`).join("")}</select>
 <label class="edits-filter" hidden><input type="checkbox" id="log-edits">수정된 기록만</label>
 </div>
 <p class="log-diff-note" hidden>이후 반영한 과거 기록도 포함합니다. 학교별 분류는 최신 상태입니다.</p>`;
}
export function revisionView(v,items,sources){
 const line=({e,action,at})=>`<li>
 <div class="entry-kind"><b class="${action==="추가"?"new-row":"edited-row"}">${action}</b>
 <time>${eventStamp(e)}</time> <strong>${stageTitle(e)}</strong></div>
 <p>${narrative(e.body)}</p>${e.vote?ballots(e.vote):""}
 <div class="log-refs">${e.refs.map(key=>{
  const s=eventSource(sources,key,e);
  if(s.privateAt)return privateSource(s);
  return `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${esc(s.title)}">${esc(s.by)} ${icon("out",13)}<span class="sr">${esc(s.title)} 새 창</span></a>`;
 }).join("")}<small>${sig(at)} 판 반영</small></div>
 </li>`;
 const [top,...more]=items;
 return `<ol class="diff-entries">${line(top)}</ol>${more.length?`<details class="earlier-diff"><summary>${esc(displayName(v))} 변경 ${more.length}건 더 보기 ${icon("down",16)}</summary><ol class="diff-entries">${more.map(line).join("")}</ol></details>`:""}`;
}
