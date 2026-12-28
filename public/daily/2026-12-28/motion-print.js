// Printable text and source links for a frozen selection. No query or school
// is sent to a QR service. Long search strings fall back to the full table.
import {QrCode} from "./qr.js?v=0e04326549d0";
import {decision,displayName,eventSource,nm,stages,stamp,voteParts,voteShare,voteBases} from "./logic.js?v=e10cedc3fe53";
import {eventStamp} from "./history.js?v=3051820001a2";
import {esc,privateSource} from "./design.js?v=ea6f9e87fbbc";

export function groupPages(groups,limit=7){
 if(!Number.isSafeInteger(limit)||limit<1)throw RangeError("invalid page limit");
 const pages=[];
 for(const {row,items} of groups){
   // Keep a meeting together when it can fit on one page.
   const group=items.map(e=>({row,e}));
   let page=pages.at(-1);
   if(page&&group.length<=limit&&page.length+group.length>limit)page=null;
   for(const entry of group){
     if(!page||page.length===limit){
       page=[];pages.push(page);
     }
     page.push(entry);
   }
 }
 return pages;
}

function qr(url){
 const code=QrCode.encodeText(url,QrCode.Ecc.QUARTILE);
 const side=code.size+8;
 let path="";
 for(let y=0;y<code.size;y++){
   for(let x=0;x<code.size;x++){
     if(!code.getModule(x,y))continue;
     const start=x;
     while(x+1<code.size&&code.getModule(x+1,y))x++;
     path+=`M${start+4} ${y+4}h${x-start+1}v1H${start+4}z`;
   }
 }
 return `<svg aria-hidden="true" viewBox="0 0 ${side} ${side}" shape-rendering="crispEdges"><path d="${path}" fill="#12253b"/></svg>`;
}

function tally(e,rates){
 if(!e.vote)return e.review?"세부 표수 대조 중":"표수 미확인";
 const parts=voteParts(e.vote).map(p=>`<span>${esc(p.name)} <b>${nm(p.count)}</b>${rates?" ("+voteShare(p.count,e.vote.total)+")":""}</span>`);
 const base=voteBases(e);
 const pair=base?`<span>찬성률 · 투표수 기준 ${base.ballots} / ${base.label} ${nm(base.n)}명 기준 ${base.present}</span>`:"";
 return `<span class="sum">합계 <b>${nm(e.vote.total)}표</b></span>${parts.join("")}${pair}`;
}

function motionLine({row,e},sources,rates){
 const isFollow=e.stage==="follow";
 const refs=e.refs.map(key=>{
   const s=eventSource(sources,key,e);
   if(s.privateAt)return privateSource(s);
   return `<a href="${esc(s.url)}">${esc(s.by)}</a>`;
 });
 return `<article class="ballot-slip">
 <div><h3>${esc(displayName(row))}</h3>
 <p>12.${row.day} ${row.time} ${esc(row.label||"소집")}</p>
 <p>${e.procedural?"절차 안건":isFollow?"후속·별도":"주요 안건"} <strong>${stages[decision(e)]}</strong></p></div>
 <div><h4>${esc(e.agenda)}</h4>
 <div class="ballot-tally">${tally(e,rates)}</div>
 <div class="ballot-proof"><time>${eventStamp(e)}</time> · ${refs.join(" / ")}</div></div></article>`;
}

// Chromium can replace same-page hash links with a PDF-only destination.
// Use the other verified Pages path so the PDF always returns to the website.
export function printTarget(url,current){
 return String(current||"").split("#")[0].split("?")[0]===url?url+"index.html":url;
}

export function printMarkup(groups,{edition,sources},route,current=""){
 if(!groups.some(group=>group.items.length))return "";
 const rates=new URLSearchParams(route.split("?")[1]||"").get("view")==="rates";
 const pages=groupPages(groups,rates?6:7),total=pages.reduce((sum,p)=>sum+p.length,0);
 const specific=route.length<=130&&/^#results\?[a-zA-Z0-9%_.~*+&=\-]+$/.test(route);
 const base=printTarget(edition.url,current);
 const url=base+(specific?route:"#results");
 const mark=qr(url);
 const counts=[28,27].map(day=>groups.reduce((n,g)=>n+(g.row.day===day?g.items.length:0),0));
 return pages.map((items,i)=>`<section class="ballot-page">
  <div class="ballot-title"><div>
   <p>총회 시계　/　2026. 12. 28　·　대법원장 탄핵소추 관련 대학 학생총회</p>
   <h2>안건별 의결표${rates?" · 표수와 비율":""}</h2>
   <p>${stamp(edition.asOf)} KST 확인　·　총회 ${groups.length}건　·　의결 ${total}건</p>
  </div><a href="${esc(url)}">${mark}${specific?"선택 조건으로 열기":"전체 의결표 열기"}</a></div>
  <div class="ballot-caption"><b>28일 소집분 ${counts[0]}건　 /　27일 소집분 ${counts[1]}건</b><span>${i+1} / ${pages.length}</span></div>
  ${items.map(item=>motionLine(item,sources,rates)).join("")}
  <div class="ballot-notes">
   <p>${rates?"괄호 안 비율은 안건별 총투표수 기준입니다. 소수 첫째 자리까지 반올림했습니다.":"안건별로 투표 인원이 다를 수 있습니다."} 0은 해당 표가 없음이 확인된 경우입니다. 기권·무효를 합쳐 발표한 경우 두 항목을 나누지 않았습니다.</p>
   <p>화면 확인과 보도·게시 시각은 의결 시각과 다를 수 있습니다. 출처명을 누르면 해당 근거로 이동합니다. QR 코드는 최신 공개판을 엽니다.</p>
   <a href="${esc(base)}#results">${esc(edition.url.slice(8))}#results</a>
  </div>
 </section>`).join("");
}

export function printMotions(groups,model,route){
 const html=printMarkup(groups,model,route,location.href);
 if(!html)return;
 const root=document.documentElement;
 const node=document.createElement("div");
 node.id="motion-printout";node.innerHTML=html;
 document.getElementById(node.id)?.remove();
 root.classList.remove("printing-folio","printing-sheet");
 document.body.append(node);root.classList.add("printing-motions");
 const done=()=>{
   if(node.isConnected){root.classList.remove("printing-motions");node.remove();}
   window.removeEventListener("afterprint",done);
 };
 window.addEventListener("afterprint",done);
 try{window.print();}catch(error){done();throw error;}
}
