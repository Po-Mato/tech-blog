import {displayName,stamp} from "./logic.js?v=abe882f18d83";

// RFC 5545 3.1 / 3.3.11. Fold by UTF-8 octets, including the continuation
// space. Escape text before folding, never in the middle of a code point.
const encoder=new TextEncoder();
const escapeText=s=>String(s).replaceAll("\\","\\\\").replace(/\r\n?|\n/g,"\\n")
 .replace(/[,;]/g,c=>"\\"+c).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g,"");
export function fold(line){
 let out="",length=0;
 for(const c of line){
   const n=encoder.encode(c).length;
   if(length+n>75){out+="\r\n ";length=1;}
   out+=c;length+=n;
 }
 return out;
}
const utc=d=>new Date(d).toISOString().slice(0,19).replace(/[-:]/g,"")+"Z";
export const startTime=v=>Date.parse(`2026-12-${v.day}T${v.time}:00+09:00`);
const subject=v=>v.consult?"학생 의견 수렴":"학생총회";
const kind=v=>v.label||"소집";
export function iCalendar(records,edition){
 const unique=new Map(records.map(v=>[v.id,v]));
 if(!unique.size)throw new Error("선택한 일정이 없습니다.");
 const dt=utc(edition.asOf);
 const seq=Math.floor((Date.parse(edition.asOf)-Date.UTC(2026,11,1))/60000);
 const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Po-Mato//Campus Clock 20261228//KO","CALSCALE:GREGORIAN"];
 for(const v of unique.values()){
   if(!/^[a-z]+$/.test(v.id))throw new Error("학교 주소 오류");
   const url=edition.url+"#school/"+v.id;
   const summary=`${displayName(v)} · ${subject(v)} ${kind(v)}`;
   const desc=[
     `공고 기준 12.${v.day} ${v.time} (한국 시간) · ${kind(v)}`,
     "실제 시작·종료 시각과 다를 수 있습니다. 변경 사항은 학교의 최근 공지를 확인하세요.",
     v.description,`총회 시계 · ${stamp(edition.asOf)} KST 기록`,url
   ].join("\n");
   // It is a marker for an announced start. Do not invent an end time, invite
   // attendees, schedule reminders, or mark the owner of this file as busy.
   lines.push("BEGIN:VEVENT",`UID:campus-clock-202612-${v.day}-${v.id}@po-mato.github.io`,"DTSTAMP:"+dt,
     "LAST-MODIFIED:"+dt,"SEQUENCE:"+seq,"DTSTART:"+utc(startTime(v)),
     "SUMMARY:"+escapeText(summary),"LOCATION:"+escapeText(v.place+(v.hybrid?" · 온라인 병행":"")),
     "CLASS:PRIVATE","TRANSP:TRANSPARENT","STATUS:TENTATIVE","DESCRIPTION:"+escapeText(desc),
     "URL:"+url,"END:VEVENT");
 }
 return lines.concat("END:VCALENDAR").map(fold).join("\r\n")+"\r\n";
}
export function wireCalendar(edition,download){
 const sheet=document.querySelector("#calendar-file");
 const list=sheet.querySelector(".calendar-list"), output=sheet.querySelector("output");
 const all=sheet.querySelector("[data-batch=all]"),later=sheet.querySelector("[data-batch=later]");
 const save=sheet.querySelector("[data-file]");
 let choices=[];
 const selected=()=>choices.filter(x=>x.input.checked).map(x=>x.v);
 const firstSelected=()=>{
   const item=choices.find(x=>x.input.checked)?.input.parentNode;
   if(item)list.scrollTop+=item.getBoundingClientRect().top-list.getBoundingClientRect().top-1;
 };
 const sync=()=>{
   const n=selected().length;
   output.textContent=`${n} / ${choices.length}건 선택`;
   save.disabled=!n;
   all.textContent=n===choices.length?"전체 해제":"전체 선택";
   later.setAttribute("aria-pressed",n>0&&choices.every(x=>x.input.checked===x.later));
 };
 list.addEventListener("change",sync);
 all.onclick=()=>{
   const isAll=selected().length===choices.length;
   choices.forEach(x=>x.input.checked=!isAll);sync();
 };
 later.onclick=()=>{choices.forEach(x=>x.input.checked=x.later);sync();firstSelected();};
 sheet.addEventListener("click",e=>{if(e.target===sheet)sheet.close();});
 sheet.querySelector(".calendar-close").onclick=()=>sheet.close();
 save.onclick=()=>{
   const rows=selected();
   if(!rows.length)return;
   const file=new Blob([iCalendar(rows,edition)],{type:"text/calendar;charset=utf-8"});
   download(file,`campus-20261228-${rows.length===1?rows[0].id:rows.length}`+".ics");
   sheet.close();
 };
 return records=>{
   if(!records.length)return;
   list.replaceChildren();
   const now=Date.now();
   choices=records.map(v=>{
     const label=document.createElement("label");
     const input=document.createElement("input");
     input.type="checkbox";input.value=v.id;
     const future=startTime(v)>now;
     const when=document.createElement("span");when.className="mono";
     when.textContent=`12.${v.day} ${v.time}`;
     const card=document.createElement("span");
     const name=document.createElement("b");name.textContent=displayName(v);
     const place=document.createElement("small");
     place.textContent=`${v.consult?subject(v):kind(v)} · ${v.place}${v.hybrid?" + 온라인":""}`;
     card.append(name,place);
     label.append(input,when,card);list.append(label);
     return {v,input,later:future};
   });
   const next=choices.some(x=>x.later);
   for(const row of choices)row.input.checked=!next||row.later;
   later.disabled=!next;
   sheet.querySelector(".calendar-buttons").hidden=records.length===1;
   sync();
   sheet.showModal();sheet.scrollTop=0;list.scrollTop=0;firstSelected();
 };
}
