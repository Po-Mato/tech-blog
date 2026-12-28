// Keep references to school broadcasters and on-site press separate from
// verified meeting events. No embedding, client clock or playback detection.
import {esc,icon,tag,locationOf} from "./design.js?v=ea6f9e87fbbc";
import {displayName,phase,sig,mainEvent,countLabel,eventSource,stageTitle} from "./logic.js?v=e10cedc3fe53";
import {eventStamp} from "./history.js?v=3051820001a2";

export function feeds(row,sources){
 const from=[...row.refs,...row.events.flatMap(e=>e.refs)];
 const cues=new Map();
 for(const e of row.events){
   if(!e.cue)continue;
   const {source:id,seconds,label}=e.cue;
   if(!e.refs.includes(id))continue;
   const link=eventSource(sources,id,e);
   if(link===sources[id])continue;
   if(!cues.has(id))cues.set(id,new Map());
   // The same screen may be cited both by an observation and by a later result.
   cues.get(id).set(seconds,{seconds,label:label||stageTitle(e),url:link.url,clock:link.clock});
 }
 return [...new Set(from)].filter(id=>sources[id].kind==="stream"&&!sources[id].privateAt).map(id=>{
   const rowCues=cues.get(id);
   return rowCues?{...sources[id],cues:[...rowCues.values()].sort((a,b)=>a.seconds-b.seconds)}:sources[id];
 }).sort((a,b)=>b.date.localeCompare(a.date)||Number(!!a.archive)-Number(!!b.archive));
}
export function channels(rows,sources){
 return new Map(rows.map(v=>[v.id,feeds(v,sources)]).filter(([,a])=>a.length));
}
const state=s=>s.archive?"다시보기":"방송 원문";
function item(v,links,edition){
 const name=esc(displayName(v));
 const cue=c=>`<a class="channel-cue" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">
 <span class="sr">${name} </span><b>${esc(c.clock)}</b> ${esc(c.label)} ${icon("out",12)}<span class="sr">부터 보기 · 유튜브 새 창</span></a>`;
 const link=s=>`<a class="channel-source" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${esc(s.title)}">
 <span class="air-icon">${icon("play",14)}</span>
 <span><strong>${esc(s.by)}</strong>
 <small>${state(s)} · ${sig(s.date)} 확인</small></span>${icon("out",16)}
 <span class="sr">${name} · ${esc(s.title)} 유튜브 새 창</span></a>${s.cues?`<div class="channel-scenes">${s.cues.map(cue).join("")}</div>`:""}`;
 const e=mainEvent(v);
 const brief=e?`<p><time>${eventStamp(e)}</time>${e.vote?" · 투표 "+e.vote.total.toLocaleString("ko-KR")+"표":e.attendance!=null?" · "+esc(countLabel(e)):""}</p>`:"<p>공고만 확인</p>";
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
 <p>확인 시각과 영상 재생 시간을 구분했습니다. 재생 시각을 누르면 해당 장면에서 시작합니다. 비공개 전환을 확인한 영상은 학교 상세에 출처와 확인 시각만 남깁니다.</p></div>
 <div class="channel-grid">${rows.map(v=>item(v,index.get(v.id),edition)).join("")}</div>`;
}
export function channelCsv(rows,index,edition){
 const head=["학교","캠퍼스","소집일","공고 시각","시간 구분","총회 단계","방송 주체","제목","화면 확인 KST","원문","자료 기준 KST","영상 재생 시간과 장면","장면별 원문"];
 return [head,...rows.flatMap(v=>index.get(v.id).map(s=>[
  v.name,v.campus,"2026-12-"+v.day,v.time,v.label||"소집",phase(v,edition.asOf),s.by,s.title,"2026-12-"+s.date,s.url,edition.asOf,
  s.cues?.map(c=>c.clock+" "+c.label).join(" / "),s.cues?.map(c=>c.url).join(" ")
 ]))];
}
