// This view always slices the 41 Dec 28 calls. The national clock advances
// even when replay is following one school. No percentage of attendance is
// encoded by the size or fill of a marker.
import {clusters,regionalPlot,regionName} from "./atlas.js?v=e4424338e44a";
import {bands,bandNames,eventStamp} from "./history.js?v=1ee94eb96807";
import {displayName,sig,mainEvent,countLabel} from "./logic.js?v=ceab06f14ba5";
import {esc,icon} from "./design.js?v=a357ef339b67";

export function timeSlices(list){
 return bands.map(id=>({id,label:bandNames[id],n:list.filter(v=>v.band===id).length})).filter(part=>part.n);
}
export function regionFor(value){
 return clusters.find(g=>g.id===value)?.id||"";
}
export function timePlot(state,selection){
 const group=clusters.find(g=>g.id===selection);
 const members=group?state.day.filter(v=>group.ids.includes(v.id)):[];
 const region=group?regionName(group,state.day):undefined;
 const plot=regionalPlot(state.day,group?.id,{clock:true,focus:state.focus,divide:timeSlices});
 return {...plot,region,members};
}
export function regionReport(region,members,frame){
 if(!members.length)return "";
 return `<div class="district-head"><h4>${esc(region)} <small>${sig(frame.date)}까지</small></h4>
 <button type="button" data-unpin>해제 ${icon("close",14)}</button></div>
 <ul>${members.map(v=>{
   const e=mainEvent(v);
   const when=e?eventStamp(e):v.time+(v.label?" "+v.label:" 공고");
   const figure=e?.attendance!=null?" · "+countLabel(e):"";
   return `<li><div><button data-action="open" class="who" data-id="${v.id}" aria-label="${esc(displayName(v))} 전체 기록 열기">${esc(displayName(v))} ${icon("out",13)}</button><span class="ink-${v.band}">${esc(v.state)}</span></div>
   <small>${esc(when+figure)}</small></li>`;
 }).join("")}</ul>
 <p>학교를 누르면 이후에 확인한 기록도 열립니다.</p>`;
}
export function mapFrame(frame,state,selection){
 const {buttons,drawing,members,region}=timePlot(state,selection);
 const hasFocus=state.day.some(v=>state.focus.has(v.id));
 return {
   figure:`<div class="map-time"><time>${sig(frame.date)}</time><span>${hasFocus?"◆ 이 시각 기록":"전국 · 28일 공고 기준"}</span></div>
     <div class="paper"><img alt="28일 캠퍼스별 기록 분포" width="535" height="570" src="./art/korea.svg">
     <svg viewBox="0 0 535 570" aria-hidden="true">${drawing}</svg>${buttons}</div>`,
   report:regionReport(region,members,frame)
 };
}
