import {mainEvent,displayName,phase,currentStage,quorum,mark,stamp,nm,people,totals,voteParts,countLabel,scheduleFor} from "./logic.js?v=7f0154c84a4b";
import {eventStamp} from "./history.js?v=1f40d448bc13";
import {locationOf,icon,esc,privateSource} from "./design.js?v=e315a58ba0ec";

// Selections contain record identifiers, not prose. Even a hand-edited URL
// can only rearrange the evidence in this edition. Do not serialize search,
// saved schools, simulated attendance, a score, or a reader's own text.
export function selection(ids,rows){
 const valid=new Set(rows.map(v=>v.id));
 return [...new Set(ids.filter(id=>valid.has(id)))].slice(0,3);
}
export const pageLink=(ids,{edition,rows})=>edition.url+"#paper/"+selection(ids,rows).join(",");
export function choose(ids,index,value){
 const next=ids.slice(),was=next.indexOf(value);
 if(was>=0)next[was]=next[index]||"";
 next[index]=value;
 return next.filter(Boolean);
}
export function panelText(v,{edition,sources}){
 const e=mainEvent(v);
 const stage=currentStage(v);
 const ref=e?.refs?.[0]||v.refs[0];
 const result=phase(v,edition.asOf);
 const vote=e?.vote;
 const detail=e?(vote?["투표 "+people(vote.total),...voteParts(vote).map(p=>p.name+" "+nm(p.count))].join("   "):
    e.review?"결과 확인 · 표수 대조 중":e.attendance!=null?countLabel(e):e.agenda||""):v.agenda?.items[0]||v.place;
 const note=e?eventStamp(e):"12."+v.day+" "+v.time+" "+(v.label||"소집 공고");
 const agenda=v.agenda;
 const salutation=vote?e.agenda||"표결":e?.agenda||(!e&&agenda?(agenda.partial||v.consult?"논의 주제":"안건"):"");
 const by=sources[ref].by;
 return {
   id:v.id,name:displayName(v),region:locationOf(v),stage,result,note,detail,
   by,caption:salutation,body:e?.body||v.description,place:v.place+(v.hybrid?" + 온라인":""),
   time:mark(v),period:scheduleFor(mark(v),1).period,
   legend:v.day===27?"12.28 첫 표결":v.label?"12.28 "+v.label:"12.28 소집 공고",
   call:"12."+v.day+" "+v.time+" "+(v.label||"소집 공고"),
   threshold:"개회 기준  "+quorum(v),vote,agenda:agenda?.items||[],consult:v.consult,
   headcount:e?.attendance!=null?countLabel(e):"",
   sources:[...new Set([ref,...v.refs,...(v.agenda?[v.agenda.ref]:[]),...v.events.flatMap(item=>item.refs)])]
 };
}
export function compose(ids,model){
 const {edition,rows}=model;
 const picked=selection(ids,rows);
 if(!picked.length)return null;
 return {cards:picked.map(id=>panelText(rows.find(row=>row.id===id),model)),
   label:stamp(edition.asOf)+" KST",url:pageLink(picked,model),summary:totals(rows)};
}

export function folioSection(model){
 const options=[...model.rows].sort((a,b)=>displayName(a).localeCompare(displayName(b),"ko"))
   .map(v=>`<option value="${v.id}">${esc(displayName(v))}</option>`).join("");
 return `<section class="spread js" id="paper" aria-labelledby="paperTitle">
 <div class="section-head"><div><div class="label">독자 편집실</div><h2 id="paperTitle">나만의 1면 만들기</h2></div></div>
 <p class="folio-deck">기록을 세 곳까지 골라 12월 28일의 한 장을 만드세요. 첫 학교의 시각에 맞춰 시계탑과 하늘이 바뀝니다.</p>
 <div class="folio-grid">
 <div class="folio-setup">
 <div class="folio-tools"><button id="folio-saved">${icon("bookmark",16)}저장한 학교</button><button id="folio-filtered">${icon("list",16)}현재 시간표</button><button id="folio-reset">${icon("repeat",16)}기본판</button></div>
 <div class="folio-fields">
 ${["첫 기사","두 번째","세 번째"].map((title,i)=>`<div class="folio-field"><label for="story-${i}"><span>0${i+1}</span>${title}</label><select id="story-${i}" data-column="${i}">${i?'<option value="">비워 두기</option>':""}${options}</select><button title="${i?"첫 기사로":"기록 열기"}" aria-label="${i?title+" 기사를 첫 기사로":"첫 기사 기록 열기"}" data-front="${i}">${icon(i?"top":"out",19)}</button></div>`).join("")}
 </div>
 <p id="folio-message" role="status"></p>
 <details class="folio-reader"><summary>지면을 글로 읽고 출처 보기 ${icon("down",16)}</summary><div id="folio-reading"></div></details>
 </div>
 <div class="studio"><button id="folio-zoom" aria-label="완성된 1면 크게 보기" aria-haspopup="dialog" disabled>
 <canvas id="folio-canvas" width="1400" height="1980" aria-hidden="true"></canvas><span>${icon("search",15)}크게 보기</span>
 </button></div>
 <div class="folio-output">
 <div class="folio-actions"><button id="folio-file" disabled>${icon("download",17)}이미지 저장</button>
 <button id="folio-share">${icon("link",17)}링크 복사</button><button id="folio-print" disabled>${icon("print",17)}인쇄</button></div>
 <p>저장한 이미지는 지금 지면 그대로 남습니다. 링크와 QR은 같은 학교를 최신 확인 기준으로 엽니다. 학교 선택과 이미지 제작은 이 기기에서만 이뤄집니다.</p>
 </div>
 </div>
 <dialog id="folio-view" aria-label="1면 확대"><div class="folio-head"><b>12월 28일 편집본</b><button id="folio-close" aria-label="확대 화면 닫기">${icon("close",21)}</button></div><img id="folio-image" alt="선택한 학교의 총회 시각과 근거를 정리한 1면"></dialog>
 </section>`;
}

function transcript(cards,model){
 return cards.map((card,i)=>`<article>
  <h3><button data-action="open" data-id="${card.id}">${i+1}. ${esc(card.name)} ${icon("out",15)}</button></h3>
  <p>${esc(card.call)} · ${esc(card.place)} · ${esc(card.threshold)}</p>
  <p><strong>${esc(card.result)}</strong> · ${esc(card.note)}${card.caption?" · "+esc(card.caption):""}${card.detail?" · "+esc(card.detail):""}</p>
  <p>${esc(card.body)}</p>
  <div class="folio-by">${card.sources.map(k=>{
    const s=model.sources[k];
    if(s.privateAt)return privateSource(s);
    return `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.by)} · ${esc(s.title)} ${icon("out",13)}<span class="sr">새 창</span></a>`;
  }).join("")}</div>
 </article>`).join("");
}
function defaultPage(model){
 const recent=model.rows.filter(v=>v.day===28&&mainEvent(v))
    .sort((a,b)=>mainEvent(b).date.localeCompare(mainEvent(a).date));
 return selection(["knut",...recent.map(v=>v.id),"gangneung","mokpo"],model.rows);
}
export function startFolio(model,{jump,show,copy,getSaved,getVisible}){
 const $=q=>document.querySelector(q);
 const canvas=$("#folio-canvas"),dialog=$("#folio-view"),pic=$("#folio-image");
 const picks=[0,1,2].map(i=>$("#story-"+i));
 const front=[0,1,2].map(i=>$('[data-front="'+i+'"]'));
 const zoom=$("#folio-zoom"),print=$("#folio-print"),file=$("#folio-file");
 const status=$("#folio-message");
 const original=defaultPage(model);
 let ids=original.slice(),revision=0,objectUrl="",edition,initialized=false;
 function markBusy(busy){
   canvas.setAttribute("aria-busy",String(busy));
   file.disabled=zoom.disabled=print.disabled=busy;
 }
 function scene(period){
   const image=new Image();
   image.src="./art/"+period+".webp";
   return image.decode().then(()=>image);
 }
 async function paint(next){
   const version=++revision;
   markBusy(true);
   try{
     const [{typeset},image]=await Promise.all([
       import("./printshop.js?v=d656b6a5d60b"),scene(next.cards[0].period),
       document.fonts?.load("800 36px Story","총회 시계"),
       document.fonts?.load("500 22px Type","출석 확인"),
       document.fonts?.load("500 24px Mono","00:45")
     ]);
     if(version!==revision)return;
     typeset(canvas,next,image);
     const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
     if(version!==revision)return;
     if(!blob)throw Error("empty png");
     if(objectUrl)URL.revokeObjectURL(objectUrl);
     objectUrl=URL.createObjectURL(blob);
     pic.src=objectUrl;
     pic.alt=next.cards.map(c=>c.name+" · "+c.note+" · "+c.result).join(", ")+" · "+next.label+" 확인";
     markBusy(false);
   }catch{
     if(version!==revision)return;
     status.textContent="이미지를 준비하지 못했습니다. ‘기본판’을 눌러 다시 시도하거나 글로 읽어 보세요.";
     $(".folio-reader").open=true;
   }
 }
 function fill(next,message="",update=true){
   next=selection(next,model.rows);
   if(!next.length){status.textContent=message||"먼저 시간표에서 학교를 저장해 주세요.";return;}
   ids=next;
   picks.forEach((sel,i)=>{
     sel.value=ids[i]||"";
     sel.disabled=i>ids.length;
     front[i].disabled=!ids[i];
   });
   edition=compose(ids,model);
   status.textContent=message||edition.cards.map(c=>c.name).join(" · ")+" 편집본";
   $("#folio-reading").innerHTML=transcript(edition.cards,model);
   if(update&&location.hash.startsWith("#paper/"))history.replaceState(null,"","#paper/"+ids.join(","));
   initialized=true;paint(edition);
 }
 function activate(){
   if(!initialized)fill(ids);
 }
 function readList(list,empty){
   if(!list.length){status.textContent=empty;return;}
   fill(list,list.length>3?"앞에서 세 곳을 가져왔습니다. 학교 이름을 눌러 교체할 수 있습니다.":"");
 }
 picks.forEach((el,i)=>{
   el.value=ids[i]||"";
   el.onchange=()=>fill(choose(ids,i,el.value));
   front[i].onclick=()=>{
     if(!i)return show(ids[0]);
     fill(choose(ids,0,ids[i]));
   };
 });
 $("#folio-saved").onclick=()=>readList(getSaved(),"시간표에서 ‘저장’을 누른 뒤 가져오세요.");
 $("#folio-filtered").onclick=()=>readList(getVisible(),"현재 시간표에 학교가 없습니다. 필터를 바꿔 보세요.");
 $("#folio-reset").onclick=()=>fill(original);
 $("#folio-share").onclick=()=>copy(pageLink(ids,model));
 file.onclick=()=>{
   if(!objectUrl||file.disabled)return;
   const a=document.createElement("a");
   a.href=objectUrl;a.download="20261228-"+ids.join("-")+".png";
   document.body.append(a);a.click();a.remove();
 };
 print.onclick=()=>{
   document.documentElement.classList.add("printing-folio");
   window.print();
 };
 window.addEventListener("afterprint",()=>document.documentElement.classList.remove("printing-folio"));
 zoom.onclick=()=>{
   dialog.showModal();document.body.classList.add("locked");
   dialog.scrollTop=0;dialog.scrollLeft=0;pic.classList.remove("paging");
   $("#folio-close").focus({preventScroll:true});
 };
 $("#folio-close").onclick=()=>dialog.close();
 dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
 dialog.onclose=()=>{if(!document.querySelector("dialog[open]"))document.body.classList.remove("locked");};
 pic.onclick=()=>pic.classList.toggle("paging");
 if("IntersectionObserver" in window){
   const observer=new IntersectionObserver(([e])=>{
    if(!e.isIntersecting)return;
    observer.disconnect();activate();
   },{rootMargin:"320px"});
   observer.observe($("#paper"));
 }else activate();
 return {
   collect(keys){
     fill(keys);
     if(location.hash!=="#paper/"+ids.join(","))history.pushState(null,"","#paper/"+ids.join(","));
     jump("paper");picks[0].focus({preventScroll:true});
   },
   visit(hash){
     if(dialog.open)dialog.close();
     if(hash==="paper"){activate();return false;}
     if(!hash.startsWith("paper/"))return false;
     const valid=selection(hash.slice(6,120).split(","),model.rows);
     if(valid.length)fill(valid,"공유받은 학교를 최신 기록으로 불러왔습니다.",false);
     else fill(original,"학교를 찾지 못해 기본판을 열었습니다.",false);
     requestAnimationFrame(()=>jump("paper"));
     return true;
   }
 };
}
