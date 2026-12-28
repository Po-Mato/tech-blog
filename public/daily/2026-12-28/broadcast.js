// Keep references to school broadcasters and on-site press separate from
// verified meeting events. No embedding, client clock or playback detection.
import {esc,icon,tag,locationOf} from "./design.js?v=8de986e3e9e6";
import {displayName,phase,sig,mainEvent,countLabel} from "./logic.js?v=e87a209bb2e7";
import {eventStamp} from "./history.js?v=4a911a0e5882";

export function feeds(row,sources){
 const from=[...row.refs,...row.events.flatMap(e=>e.refs)];
 return [...new Set(from)].map(id=>sources[id]).filter(x=>x.kind==="stream")
  .sort((a,b)=>b.date.localeCompare(a.date));
}
export function channels(rows,sources){
 return new Map(rows.map(v=>[v.id,feeds(v,sources)]).filter(([,a])=>a.length));
}
const state=s=>s.archive?"다시보기":"방송 원문";
function item(v,links,edition){
 const name=esc(displayName(v));
 const link=s=>`<a class="channel-source" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${esc(s.title)}">
 <span class="air-icon">${icon("play",14)}</span>
 <span><strong>${esc(s.by)}</strong>
 <small>${state(s)} · ${sig(s.date)} 확인</small></span>${icon("out",16)}
 <span class="sr">${name} · ${esc(s.title)} 유튜브 새 창</span></a>`;
 const e=mainEvent(v);
 const brief=e?`<p><time>${eventStamp(e)}</time>${e.vote?" · 투표 "+e.vote.total.toLocaleString("ko-KR")+"명":e.attendance!=null?" · "+esc(countLabel(e)):""}</p>`:"<p>공고만 확인</p>";
 return `<article class="channel" data-channel="${v.id}">
 <div class="station"><span>${esc(locationOf(v))} · ${v.time} ${v.label||"소집"}</span>
 <h3><button data-action="open" data-id="${v.id}">${name} ${icon("arrow",15)}</button></h3></div>
 <div class="channel-news">${tag(v,edition.asOf)}${brief}</div>
 <div class="air-links">${links.map(link).join("")}</div>
 <button class="channel-save" data-action="save" data-id="${v.id}" aria-label="${name} 저장"></button>
 </article>`;
}
export function broadcastList(rows,index,edition){
 const size=rows.reduce((n,v)=>n+index.get(v.id).length,0);
 return `<div class="channel-note">
 <b>${icon("radio",20)} ${rows.length}곳 · 영상 ${size}개</b>
 <p>시각은 화면을 마지막으로 확인한 때입니다. YouTube에서 열리며 방송 종료 후 비공개로 바뀔 수 있습니다.</p></div>
 <div class="channel-grid">${rows.map(v=>item(v,index.get(v.id),edition)).join("")}</div>`;
}
export function channelCsv(rows,index,edition){
 const head=["학교","캠퍼스","소집일","공고 시각","시간 구분","총회 단계","방송 주체","제목","화면 확인 KST","원문","자료 기준 KST"];
 return [head,...rows.flatMap(v=>index.get(v.id).map(s=>[
  v.name,v.campus,"2026-12-"+v.day,v.time,v.label||"소집",phase(v,edition.asOf),s.by,s.title,"2026-12-"+s.date,s.url,edition.asOf
 ]))];
}
