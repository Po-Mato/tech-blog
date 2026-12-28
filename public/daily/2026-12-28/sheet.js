// The horizontal axis is a sequence of dated observations. Neither the
// space between them nor the width of a mark measures attendance or duration.
import {displayName,groupFor,groupLabels,mainEvent,moment,stamp,stageTitle} from "./logic.js?v=e10cedc3fe53";
import {icon,esc} from "./design.js?v=9bf115e7c461";
import {eventStamp} from "./history.js?v=3051820001a2";

export const sheetOrders={time:"공고 시각순",area:"지역순",stage:"단계별"};
const priority=["decided","other","opened","seen","call"];
const value=date=>moment(date)-moment("28 00:00");
export const sheetRoute=by=>"#sheet"+(by==="time"?"":"?by="+by);
const padded=n=>String(n).padStart(2,"0");
const hour=m=>padded((m/60)%24);
function tick(m){
 return {m,label:m&&m%1440===0?padded(28+m/1440)+"일":hour(m)};
}
function timeWord(e){
 if(!e)return "공고만";
 if(e.date.length===2)return e.date+"일 시각 미상";
 return (e.date.slice(0,2)==="28"?"":e.date.slice(0,2)+"일 ")+e.date.slice(3)+
  (e.approx?"께":e.report?" 보도·게시":e.observed?" 화면":"");
}
function dot(e){
 if(e.stage==="follow"||e.stage==="note")return "extra";
 return groupFor({events:[e]});
}
export function prepareSheet(model,sort){
 const by=Object.hasOwn(sheetOrders,sort)?sort:"time";
 const at=stamp(model.edition.asOf);
 const rows=model.rows.filter(v=>v.day===28).map(v=>{
   const latest=mainEvent(v);
   const marks=v.events.filter(e=>e.date.length>2).map(e=>({at:value(e.date),kind:dot(e),label:eventStamp(e)+" "+stageTitle(e)}));
   return {id:v.id,name:displayName(v),area:v.area,time:v.time,call:v.label||"소집",scheduled:value("28 "+v.time),group:groupFor(v),
    marks,n:v.events.length,status:latest?stageTitle(latest):"공고만",when:latest?(latest.review?"표수 대조 중":timeWord(latest)):"—"};
 });
 const key=r=>by==="area"?r.area:by==="stage"?groupLabels[r.group]:r.time;
 rows.sort((a,b)=>{
   const cmp=by==="stage"?priority.indexOf(a.group)-priority.indexOf(b.group):
      by==="area"?a.area.localeCompare(b.area,"ko"):0;
   return cmp||a.scheduled-b.scheduled||a.name.localeCompare(b.name,"ko");
 });
 const moments=rows.flatMap(v=>[v.scheduled,...v.marks.map(m=>m.at)]);
 const start=Math.floor(Math.min(12*60,...moments)/60)*60;
 const last=Math.max(20*60,...moments);
 const step=last-start<=600?60:last-start<=1080?120:240;
 // Keep the new date legible even when the last event is just after midnight.
 const end=Math.ceil(last/step)*step;
 const ticks=[];
 for(let m=start;m<=end;m+=60){
   if(m===start||m===end||m%step===0&&m-start>=step*.6&&end-m>=step*.6)ticks.push(tick(m));
 }
 const percent=m=>100*(m-start)/(end-start);
 const items=rows.map((r,i)=>({...r,first:i===0||key(r)!==key(rows[i-1]),section:key(r),
   x:percent(r.scheduled),marks:r.marks.map(m=>({...m,x:percent(m.at)}))}));
 const total=items.reduce((s,r)=>s+r.n,0),timed=items.reduce((s,r)=>s+r.marks.length,0);
 return {by,order:sheetOrders[by],items,ticks:ticks.map(t=>({...t,x:percent(t.m)})),at,total,timed,
   counts:Object.keys(groupLabels).map(k=>({k,name:groupLabels[k],n:items.filter(v=>v.group===k).length})),
   url:model.edition.url+sheetRoute(by)};
}

export function sheetSection(){
 return `<section id="sheet" class="js" aria-labelledby="sheet-title" hidden>
 <div class="sheet-top"><div><span class="ink-label">12월 28일 소집 · 41건</span><h2 id="sheet-title">전국 총회 기록표</h2></div>
 <div class="sheet-tools">
 <button id="sheet-link">${icon("link",16)}표 링크</button>
 <button id="sheet-print" disabled>${icon("print",16)}A4 인쇄</button>
 <button id="sheet-file" disabled>${icon("download",16)}한 장 저장</button></div></div>
 <div class="sheet-caption"><p id="sheet-time"></p>
 <p>학교를 누르면 시각별 근거가 열립니다. 점 사이의 간격은 기록된 시각의 차이입니다.</p></div>
 <p id="sheet-note" role="status"></p>
 <div class="sheet-key"><select id="sheet-order" aria-label="기록표 순서">${Object.entries(sheetOrders).map(([id,s])=>`<option value="${id}">${s}</option>`).join("")}</select>
 <div class="sheet-signs">${Object.entries({planned:"공고",seen:"현장",opened:"개회·심의",decided:"가결·부결",other:"그 외 결론",extra:"추가·후속"}).map(([id,s])=>`<span><i class="dot-${id}"></i>${s}</span>`).join("")}</div></div>
 <div id="sheet-grid"></div>
 <p class="sheet-caption">대표 상태는 주 안건 기준입니다. 표수 대조 중인 곳은 해당 학교를 눌러 설명을 확인하세요. ‘화면’은 화면 확인 시각, ‘보도·게시’는 자료가 나온 시각입니다. 같은 시각의 표시는 겹칠 수 있습니다. 시각이 없는 기록은 점으로 표시하지 않습니다. QR과 링크는 최신 공개판으로 연결됩니다.</p>
 <div class="sheet-bottom"><button id="sheet-up">순서·저장 ${icon("top",16)}</button><a href="#report">기록표 접기 ${icon("top",16)}</a></div>
 <canvas aria-hidden="true" id="sheet-canvas" width="1" height="1"></canvas>
 </section>`;
}
function grid(data){
 const {ticks,items}=data;
 const guides=ticks.map(t=>`<i class="sheet-line" style="left:${t.x}%"></i>`).join("");
 const scale=ticks.map(t=>`<i style="left:${t.x}%">${t.label}</i>`).join("");
 return `<div class="sheet-head sheet-row" aria-hidden="true"><span>공고</span><span>학교·캠퍼스</span><span>지역</span>
 <span class="sheet-hours">${scale}</span><span>대표 상태</span><span>기준·확인</span></div>
 ${items.map(r=>{
   const dots=r.marks.map(m=>`<i class="dot-${m.kind}" title="${esc(m.label)}" style="left:${m.x}%"></i>`).join("");
   return `<button class="sheet-row${r.first?" sheet-break":""}" data-id="${r.id}" data-action="open">
   <span class="sheet-when">${r.time}${r.call==="소집"?`<span class="sr"> 소집</span>`:`<small> 입장</small>`}</span>
   <span class="sheet-school">${esc(r.name)}</span><span class="sheet-area">${esc(r.area)}</span>
   <span class="sheet-track" aria-hidden="true">${guides}<i class="dot-planned" style="left:${r.x}%"></i>${dots}</span>
   <span class="sheet-state ink-${r.group==="call"?"pending":r.group}">${r.status}</span>
   <span class="sheet-stamp">${r.when}</span><span class="sr">기록 ${r.n}건 · 근거 보기</span></button>`;
 }).join("")}`;
}

export function wireSheet(model,{jump,copy,interrupt}){
 const $=q=>document.querySelector(q);
 const panel=$("#sheet"),select=$("#sheet-order"),link=$("#sheet-link"),file=$("#sheet-file"),print=$("#sheet-print");
 const canvas=$("#sheet-canvas"),note=$("#sheet-note"),launch=$("#show-sheet");
 let data=null;
 async function make(next){
   print.disabled=file.disabled=true;note.textContent="";
   try{
     const [{drawSheet}]=await Promise.all([import("./sheet-print.js?v=c0cddadae8c2"),document.fonts?.load("800 48px Story","전국 총회 기록표"),
       document.fonts?.load("600 23px Type","학생총회"),document.fonts?.load("500 21px Mono","18:30")]);
     if(data!==next)return;
     drawSheet(canvas,next);
     file.disabled=print.disabled=false;
   }catch{
     if(data===next)note.textContent="이미지 준비에 실패했습니다. 표를 다시 열거나 학교별 기록을 이용해 주세요.";
   }
 }
 function open(by){
   const next=data=prepareSheet(model,by);
   select.value=next.by;
   panel.hidden=false;launch.setAttribute("aria-expanded","true");
   $("#sheet-time").textContent=next.at+" KST 확인 · 경과 "+next.total+"건"+(next.timed===next.total?"":" 중 시각이 있는 "+next.timed+"건 표시");
   $("#sheet-grid").innerHTML=grid(next);
   make(next);
 }
 function hide(){
   if(panel.hidden)return;
   data=null;panel.hidden=true;
   if(location.hash.startsWith("#sheet"))history.replaceState(null,"","#report");
   launch.setAttribute("aria-expanded","false");
   canvas.width=canvas.height=1;$("#sheet-grid").replaceChildren();
 }
 launch.onclick=e=>{
   if(!panel.hidden){
    e.preventDefault();hide();
   }
 };
 select.onchange=()=>{
   open(select.value);history.replaceState(null,"",sheetRoute(data.by));
 };
 link.onclick=()=>{if(data)copy(data.url);};
 file.onclick=()=>{
   if(!data||file.disabled)return;
   // Encode only the selected order while the download gesture is active.
   const link=document.createElement("a");
   try{
     link.href=canvas.toDataURL("image/png");
     if(!link.href.startsWith("data:image/png;"))throw Error("png");
     link.download="20261228-총회기록표-"+data.at.replace(/\D/g,"")+"-"+data.by+".png";
     document.body.append(link);link.click();note.textContent="";
   }catch{
     note.textContent="이미지를 저장할 수 없습니다. A4 인쇄를 눌러 PDF로 저장할 수 있습니다.";
   }finally{link.remove();}
 };
 const root=document.documentElement;
 print.onclick=()=>{if(data&&!print.disabled){root.classList.add("printing-sheet");window.print();}};
 window.addEventListener("afterprint",()=>root.classList.remove("printing-sheet"));
 $("#sheet-up").onclick=()=>{jump("sheet");select.focus({preventScroll:true});};
 return {
   location:()=>panel.hidden?"":sheetRoute(data.by),hide,
   visit(hash,params){
     if(hash!=="sheet"){hide();return false;}
     interrupt();open(params.get("by"));requestAnimationFrame(()=>jump("sheet"));return true;
   }
 };
}
