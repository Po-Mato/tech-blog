import {eventStamp} from "./history.js?v=9b6d66588014";
import {agendaItems,secondaryStatus,mainEvent,stageTitle,stages,moment,clockPose,displayName,mark,phase,quorum,nm,people,sig,currentStage,voteParts,ruleText,terminal,countLabel,eventSource} from "./logic.js?v=47810760375a";

export const esc=value=>String(value??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
// Korean line breaking can wrap just after the thousands separator on iOS.
// Keep the visible count and its unit intact without changing copy or exports.
export const narrative=value=>esc(value).replace(/\d{1,3}(?:,\d{3})+(?:명|표|곳|건|개(?:교)?)?/g,'<span class="whole-count">$&</span>');
const paths={
  radio:"M9.8 9a3 3 0 1 1 4.4 0 3 3 0 0 1-4.4 0ZM7 3Q3 7 7 12M17 3q4 4 0 9M12 10 7 22m5-12 5 12M9 18h6",
  calendar:"M4 5h16v16H4ZM8 3v5m8-5v5M4 11h16m-11 5h6m-3-3v6",
  page:"M3 4h18v16H3Zm4 4h10M7 12h4v4H7Zm8 0h2m-2 4h2",
  back:"M20 12H4m7 7-7-7 7-7",arrow:"M4 12h16m-7-7 7 7-7 7",
  out:"M6 18 18 6M6 6h12v12",close:"M6 18 18 6M6 6l12 12",down:"m6 9 6 6 6-6",
  next:"m9 6 6 6-6 6",prev:"m15 6-6 6 6 6",top:"M12 21V3M5 10l7-7 7 7",
  eye:"M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  play:"M6 4 20 12 6 20Z",pause:"M6 4h4v16H6zM14 4h4v16h-4z",repeat:"M4 11a8 8 0 1 1 2 6M4 4v7h7",
  search:"M18 10a8 8 0 1 0-16 0 8 8 0 1 0 16 0ZM16 16l6 6",
  map:"m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3ZM9 3v15m6-12v15",
  list:"M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1",
  clock:"M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0ZM12 6v6l4 2",
  link:"M8 10 5 13a4 4 0 0 0 6 6l3-3M16 14l3-3a4 4 0 0 0-6-6l-3 3M9 15l6-6",
  share:"M8 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0ZM22 5a3 3 0 1 0-6 0 3 3 0 1 0 6 0ZM22 19a3 3 0 1 0-6 0 3 3 0 1 0 6 0ZM8 11l8-5M8 13l8 5",
  plus:"M5 12h14m-7-7v14",minus:"M5 12h14",check:"m4 12 5 5L20 6",download:"M12 2v14M6 10l6 6 6-6M3 17v4h18v-4",bookmark:"M6 3h12v18l-6-4-6 4Z",
  info:"M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0ZM12 11v6M12 7v.4",
  compare:"M4 7h16l-4-4M20 17H4l4 4",pencil:"M3 21l1-6L16 3q1-1 2 0l3 3q1 1 0 2L9 20zM14 5l5 5",
  print:"M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6zM17 11h1",
  sound:"M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14",mute:"M3 9h4l5-5v16l-5-5H3zM16 9l6 6M22 9l-6 6"
};
export const icon=(name,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="${["play","pause"].includes(name)?"currentColor":"none"}" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8"><path d="${paths[name]}"/></svg>`;
export const tower=`<svg viewBox="0 0 40 46" width="31" height="37" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 43h34M7 43V16m26 0v27M3 16 20 5l17 11ZM20 5V1M6 34h28M12 39v4m8-4v4m8-4v4"/><circle cx="20" cy="25" r="6.5"/><path d="M20 21v4l3 1.5" stroke-width="1.85"/></svg>`;
// The panorama fills a wide artboard on mobile, but only its center-right
// portion is visible. Keep high-DPR phones on the smaller copy for all scenes.
// Use identical candidates in the cover and the book so the selected file
// can be shared, including on high-density desktops and after a resize.
const smallScreen="(max-width: 900px)";
const coverWidth="(min-width: 1652px) 1651px, 100vw";
const candidates=src=>`${src}-sm.webp 1200w, ${src}.webp 1983w`;
export function coverPreload(){
 const src="./art/night";
 return `<link rel="preload" as="image" fetchpriority="high" media="${smallScreen}" href="${src}-sm.webp">
<link rel="preload" as="image" fetchpriority="high" media="not all and ${smallScreen}" imagesrcset="${candidates(src)}" imagesizes="${coverWidth}">`;
}
function sceneImage(period,attributes,options){
 if(!["night","day","dusk"].includes(period))throw Error("unknown period");
 const src=`./art/${period}`;
 return `<picture ${attributes}><source media="${smallScreen}" srcset="${src}-sm.webp"><img src="${src}.webp" srcset="${candidates(src)}" sizes="${coverWidth}" alt="" width="1983" height="793"${options}></picture>`;
}
export const artwork=(period,initial=false)=>sceneImage(period,`class="painting" data-paint="${period}"`,initial?' fetchpriority="high"':"");
export const nightBackdrop=()=>sceneImage("night",'class="night-backdrop" aria-hidden="true"',' loading="lazy" decoding="async"');
export function dial(at){
 const [h,m]=clockPose(at);
 const ticks=Array.from({length:60},(_,n)=>`<path transform="rotate(${n*6})" d="M0 -56v${n%5?3:9}" stroke-width="${n%5?1.4:3.4}"/>`).join("");
 return `<svg class="dial" aria-hidden="true" viewBox="0 0 1983 793" xmlns="http://www.w3.org/2000/svg">
 <g transform="translate(1449.5 305)" stroke="#3d2c29" fill="#3d2c29" stroke-linecap="round">${ticks}
 <g id="hour" transform="rotate(${h})"><path d="M0 11 0-32" stroke-width="5.2"/><path d="M0 -36 4 -25 0 -28 -4 -25Z"/></g>
 <g id="minute" transform="rotate(${m})"><path d="M0 12 0-45" stroke-width="3.2"/><path d="M0 -48 3 -38 0 -40 -3 -38Z"/></g>
 <circle r="5"/><circle r="2" stroke="none" fill="#f1bf6f"/></g></svg>`;
}
export const locationOf=v=>v.area+(v.area!==v.city?" "+v.city:"");
export const tag=(v,date)=>{
 const value=currentStage(v);
 const tone=terminal.includes(value)?"end":value!=="call"?"open":phase(v,date)==="결과 미확인"?"none":"call";
 return `<span class="tag ${tone}">${phase(v,date)}</span>`;
};
export const privateSource=s=>`<span class="private-source">${esc(s.by)} · ${sig(s.date)} 화면 확인 · ${sig(s.privateAt)} 비공개 확인</span>`;
export function sourceList(ids,sources,e){
 return `<ul class="refs">${[...new Set(ids)].map(id=>{
   const s=eventSource(sources,id,e);
   if(s.privateAt)return `<li>${privateSource(s)}</li>`;
   return `<li><a target="_blank" rel="noopener noreferrer" href="${esc(s.url)}"><strong>${esc(s.by)}</strong> <span>${esc(s.title)}${s.date?" · "+sig(s.date)+(s.kind==="stream"?" 화면 확인":""):""}</span><span class="sr"> (새 창)</span></a></li>`;
 }).join("")}</ul>`;
}
export function ballots(vote){
 const parts=voteParts(vote);
 return `<div class="ballots"><b>투표 ${nm(vote.total)}표</b><div class="strips" aria-hidden="true">${parts.map(p=>`<i class="v-${p.key}" style="width:${p.count/vote.total*100}%"></i>`).join("")}</div>
 <div class="breakdown">${parts.map(p=>`<span><i class="v-${p.key}"></i>${p.name} <b>${nm(p.count)}</b></span>`).join("")}</div></div>`;
}
export function evidence(v,e){
 const count=e.attendance==null?"":`<div class="headcount">
  <b>${esc(countLabel(e))}</b>${v.q&&!v.disputed&&!e.noScale?`<span>개회 기준 ${quorum(v)}</span>`:""}
 </div>`;
 return count+(e.vote?ballots(e.vote):"");
}
export function timeline(v,sources){
 if(!v.events?.length)return "";
 return `<div class="chronicle"><h3>확인된 기록</h3>${v.events.map((e,i)=>`<article tabindex="-1" data-history="${i}">
 <header><b>${stageTitle(e)}</b><span>${eventStamp(e)}</span></header>
 <p>${narrative(e.body)}</p>${evidence(v,e)}${sourceList(e.refs,sources,e)}</article>`).join("")}</div>`;
}
function agendaRows(v){
 const items=agendaItems(v);
 if(!items.some(item=>item.e))return items.map(item=>`<li>${esc(item.title)}</li>`).join("");
 return items.map(({title,e,outcome,step,index,poll})=>{
   const result=poll?`${poll.result} 발표 · 재석 ${nm(poll.total)}명 중 찬성 ${nm(poll.yes)}표`:outcome?stages[outcome]:e?.stage==="opinion"?"의견 수렴 · 공식 의결 제외":step?step+" · 결과 미확인":v.consult?"의견 집계 미확인":"결과 미확인";
   const evidence=e?`<button type="button" class="js" data-action="agenda" data-index="${index}"><time>${eventStamp(e)}</time> 근거 ${icon("down",14)}</button>`:"";
   return `<li>${esc(title)}<span class="item-step"><b class="${outcome||poll?"voted":"unchecked"}">${esc(result)}</b>${evidence}</span></li>`;
 }).join("");
}
function agendaNote(v,sources){
 const a=v.agenda;if(!a)return "";
 const list=a.partial?"ul":"ol";
 const ref=sources[a.ref];
 return `<section class="motions">
  <h3>${a.partial?"확인된 논의 주제":"공고·보도에 실린 안건"}</h3>
  <${list}>${agendaRows(v)}</${list}>
  ${a.report?`<p>${esc(a.report)}</p>`:""}
  ${ref.privateAt?privateSource(ref):`<a href="${esc(ref.url)}" target="_blank" rel="noreferrer noopener">${esc(ref.by)} · 안건 근거 ${icon("out",14)}<span class="sr">새 창</span></a>`}
 </section>`;
}
export function detail(v,sources){
 const early=agendaItems(v).some(item=>item.e);
 return `<div class="brief">${readout(v,sources)}
 ${early?agendaNote(v,sources):""}
 ${v.day===28&&v.events?.some(e=>e.attendance!=null)?`<button class="js trace-launch" data-action="attendance" data-id="${v.id}">${icon("clock",16)}시각별 인원·근거 보기 ${icon("next",14)}</button>`:""}
 <dl><div><dt>${v.label||"소집 시간"}</dt><dd>12.${v.day} ${v.time}</dd></div>
 <div><dt>캠퍼스 · 장소</dt><dd>${locationOf(v)} · ${esc(v.place)}${v.hybrid?" + 온라인":""}</dd></div>
 <div><dt>개회 기준</dt><dd>${quorum(v)}${v.base?` <small>(${people(v.base)} 중 ${v.ratio}분의 1)</small>`:""}</dd></div>
 ${v.rule||v.proxy?`<div><dt>의결 기준</dt><dd>${v.voteFloor?people(v.voteFloor)+" 이상 출석 · ":""}${ruleText(v)} 찬성</dd></div>`:""}
 </dl>
 ${v.disputed?`<button class="js basis-jump" data-action="basis" data-id="${v.id}">${icon("compare",16)}개회 기준 출처별로 대조하기</button>`:""}
 ${v.proxy?`<button class="js basis-jump" data-action="proxy">${icon("compare",16)}개회 인원과 투표수가 다른 이유</button>`:""}
 ${v.consult?'<p class="consult">소집 공고에 따라 학생 의견 수렴으로 분류합니다. 총학생회의 가결 발표는 별도로 적고, 구속력 있는 의결 건수에서 제외합니다.</p>':""}
 <p>${esc(v.description)}</p>
 ${v.colleges?`<details class="college-list"><summary>단과대별 최소 인원 ${icon("down",14)}</summary>
 <ul>${v.colleges.items.map(([title,,minimum])=>`<li>${esc(title)} <b>${people(minimum)}</b></li>`).join("")}</ul>
 <p>전체 회원의 10분의 1 이상과 단과대별 기준을 함께 적용합니다. 기타 소속은 전체 출석에만 더합니다. 표결 전 의장이 의결권자와 필요 찬성 수를 안내합니다.</p>
 <button class="js outline" data-action="colleges">가상 출석으로 두 조건 비교하기</button></details>`:""}
 ${early?"":agendaNote(v,sources)}
 ${timeline(v,sources)}<h3>공고와 보도</h3>${sourceList(v.refs,sources)}
 </div>`;
}
export function record(v,edition,sources){
 const later=secondaryStatus(v);
 const state=later==="pending"?"다른 안건 결과 미확인":later==="covered"?"다른 안건 결과 확인":"";
 const extra=v.day===27?"전날 소집":v.label?"입장":v.consult?"의견 수렴":"";
 return `<details class="record" id="row-${v.id}" data-id="${v.id}"><summary>
 <span class="record-at"><span class="mono">${mark(v)}${v.day===27?"<sup>께</sup>":""}</span>${extra?`<small>${extra}</small>`:""}</span>
 <span class="uni"><b>${esc(displayName(v))}</b><small>${locationOf(v)} · ${esc(v.place)}${v.hybrid?" + 온라인":""}</small>${state?`<small class="later-${later}">${state}</small>`:""}</span>
 <span class="threshold">${quorum(v)}</span>${tag(v,edition.asOf)}<span class="chevron">${icon("down",18)}</span>
 </summary>
 <div class="inside"><div class="toolrow js"><button data-action="open" data-id="${v.id}">${icon("out",16)}기록 열기</button><button data-action="save" data-id="${v.id}">${icon("bookmark",15)}저장</button>
 <button data-action="compare" data-id="${v.id}">${icon("compare",16)}비교</button><button data-action="copy" data-id="${v.id}">${icon("link",16)}링크</button>
 <button data-action="calendar" data-id="${v.id}" aria-haspopup="dialog">${icon("calendar",16)}달력</button>
 <button data-action="page" data-id="${v.id}">${icon("page",16)}1면 만들기</button></div>
 ${detail(v,sources)}</div>
 </details>`;
}

// Restrict the chart to actual measurements in one series. Publication
// times, screen observations without a timestamp and estimates belong in
// the written record. Horizontal spacing uses elapsed minutes.
export function measurements(v){
 const last=mainEvent(v);
 if(last?.attendance==null||v.disputed||last.vote||last.noScale)return [];
 const data=v.events.filter(e=>e.attendance!=null&&!e.observed&&!e.noScale&&!e.report&&
   !e.approx&&!e.estimated&&e.date.length>2&&(last.basis||"출석")===(e.basis||"출석"));
 if(data.length<2||data.at(-1)!==last||data[0].date.slice(0,2)!==last.date.slice(0,2))return [];
 if(data.some((e,n)=>n&&moment(e.date)<=moment(data[n-1].date)))return [];
 const first=moment(data[0].date),span=moment(last.date)-first;
 const peak=Math.max(1,...data.map(e=>e.attendance));
 return data.map(e=>({at:e.date.slice(3),n:e.attendance,
  x:6+Math.round((moment(e.date)-first)*288/span),y:49-Math.round(e.attendance*43/peak)}));
}
function samples(v){
 const ticks=measurements(v);
 if(!ticks.length)return "";
 const first=ticks[0],last=ticks.at(-1);
 const label=(mainEvent(v).basis||"출석")+" 인원 · "+ticks.map(t=>t.at+" "+people(t.n)).join(", ");
 const caption=t=>`<span>${t.at} <b>${people(t.n)}</b></span>`;
 return `<figure class="trend">
 <svg viewBox="0 0 300 51" role="img" aria-label="${esc(label)}">
  <path class="scale" d="M6 49H294M6 27H294M6 6H294"/>
  ${ticks.map(t=>`<path class="post" d="M${t.x} 49V${t.y}"/>`).join("")}
  <polyline points="${ticks.map(t=>t.x+","+t.y).join(" ")}"/>
  ${ticks.map(t=>`<circle cx="${t.x}" cy="${t.y}" r="3.2"/>`).join("")}
 </svg><figcaption>${caption(first)}<span>${ticks.length}개 시점</span>${caption(last)}</figcaption></figure>`;
}
export function readout(v,sources){
 const e=mainEvent(v);
 if(!e)return "";
 const ix=v.events.indexOf(e),s=eventSource(sources,e.refs[0],e);
 const count=e.attendance!=null;
 let headline;
 if(e.vote){
   const parts=voteParts(e.vote).map(p=>`<span>${esc(p.name)} <b>${nm(p.count)}</b></span>`);
   headline=`<strong>${esc(e.agenda)} · ${stageTitle(e)}</strong>
    <div class="read-vote"><b>투표 ${nm(e.vote.total)}표</b>${parts.join("")}</div>`;
 }else if(count){
   const context=v.q!=null&&!v.disputed&&!e.noScale?"개회 기준 "+quorum(v):"";
   const brief=e.noScale||(e.stage!=="waiting"&&e.stage!=="scene")?`<p>${narrative(e.body)}</p>`:"";
   headline=`<div class="tally-line"><strong>${esc(countLabel(e))}</strong>
    ${context?`<span>${context}</span>`:""}</div>${samples(v)}${brief}`;
 }else{
   headline=`<p>${narrative(e.body)}</p>`;
 }
 return `<section class="readout" aria-label="주요 기록">
 <div class="readout-head"><b>${stageTitle(e)}</b><time>${eventStamp(e)}</time></div>
 ${headline}
 <div class="readout-source">
 ${s.privateAt?privateSource(s):`<a target="_blank" href="${esc(s.url)}" rel="noopener noreferrer">${esc(s.by)} ${icon("out",13)}<span class="sr"> 근거 새 창</span></a>`}
 <button class="js" data-action="evidence" data-index="${ix}">기록 보기 · ${v.events.length}건 ${icon("down",14)}</button></div></section>`;
}
