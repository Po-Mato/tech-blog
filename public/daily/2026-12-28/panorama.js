import {printTarget,displayName,mainEvent,stamp,sig,project,stageTitle} from "./logic.js?v=95768e3d3efb";
import {classify,eventStamp,snapshot} from "./history.js?v=055bc6d29820";
import {icon,esc,narrative,sourceList} from "./design.js?v=dadbb86dd923";

// Rails are ordered north to south. Each line ends at the campus's own
// projected point. No city-centre substitute and no random pin displacement.
export const rails=[
 "syu kwangwoon sku smuseoul hansung sejong chongshin ginue inu tuk hufs khu yongin mju smucheonan koreatech knuh jbnu gnue chosun mokpo".split(" "),
 "hallym chuncheon gangneung samcheok wonju yonsei konkuk knue kaist kumoh daegu knu yeungnam dhu inje cup deu ksu pknu tu".split(" ")
];
const short={
 gangneung:"강원대 강릉",chuncheon:"강원대 춘천",samcheok:"강원대 삼척·도계",wonju:"강원대 원주",
 ginue:"경인교대",khu:"경희대 국제",mju:"명지대 자연",hufs:"외대 글로벌",smuseoul:"상명대 서울",smucheonan:"상명대 천안",yonsei:"연세대 미래",
 knuh:"한국전통문화대",koreatech:"한국기술교육대",konkuk:"건국대 글로컬",tuk:"한국공학대",kaist:"KAIST",jbnu:"전북대",chongshin:"총신대",knu:"경북대",
 kumoh:"금오공대",dhu:"대구한의대",inje:"인제대",pknu:"부경대",mokpo:"목포대"
};
export const miniName=v=>short[v.id]||v.name;
export const keyNames={call:"공고만",seen:"현장",opened:"개회·심의",passed:"가결",rejected:"부결",adjourned:"미개회",opinion:"의견 수렴",closed:"종료",deferred:"연기",cancelled:"취소"};
function keyAt(v){
 if(v.band==="decided"||v.band==="other")return mainEvent(v).stage;
 if(v.band==="later"||v.band==="pending")return "call";
 return v.band;
}
const asMinute=s=>s.replace(" ","-");
const midnight="29 00:00";
const first="28 12:00";
const lastAt=edition=>stamp(edition.asOf).slice(3);
const cutRows=(rows,edition,date)=>snapshot(rows,{date,items:[],final:date===lastAt(edition)}).day;

// Each side contains only the records that were dated at or before its cut.
// A second motion, a later headcount, or a note alone is not a category change.
export function panorama({rows,edition},from,to){
 const left=cutRows(rows,edition,from),right=cutRows(rows,edition,to);
 const pairs=right.map((v,i)=>{
   const before=keyAt(left[i]),after=keyAt(v);
   return {id:v.id,a:left[i],b:v,before,after,changed:before!==after};
 });
 const totals=Object.keys(keyNames).map(key=>({
  key,name:keyNames[key],before:pairs.filter(r=>r.before===key).length,after:pairs.filter(r=>r.after===key).length
 })).filter(t=>t.before||t.after);
 return {from,to,pairs,totals,changed:pairs.filter(p=>p.changed).length};
}

export function rangeOptions({rows,edition}){
 const end=lastAt(edition);
 const times=new Set([first,midnight,end]);
 for(let h=13;h<=47;h++){
   const at=(h<24?"28 ":"29 ")+String(h%24).padStart(2,"0")+":00";
   if(at<=end)times.add(at);
 }
 for(const v of rows.filter(v=>v.day===28)){
   times.add("28 "+v.time);
   for(const e of v.events)if(e.date>=first&&e.date<=end)times.add(e.date);
 }
 return [...times].filter(v=>v>=first&&v<=end).sort();
}
export function validCut(s,end){
 if(!/^2[89]-([01]\d|2[0-3]):[0-5]\d$/.test(s||""))return "";
 const date=s.replace("-"," ");
 return date>=first&&date<=end?date:"";
}
export function fromSearch(params,edition){
 const end=lastAt(edition),defaultA=end>midnight?midnight:first;
 const to=validCut(params.get("to"),end);
 let b=to&&to>first?to:end;
 const a=validCut(params.get("from"),end);
 const from=a&&a<b?a:defaultA<b?defaultA:first;
 const school=params.get("school");
 return {from,to:b,changed:params.get("changed")==="1",school:rails.some(side=>side.includes(school))?school:""};
}
export function panoramaHash({from,to,changed,school}){
 const p=new URLSearchParams({from:asMinute(from),to:asMinute(to)});
 if(changed)p.set("changed","1");
 if(school)p.set("school",school);
 return "#panorama?"+p;
}

export function placePoint(row,width,height){
 const unit=Math.min(width/535,height/570);
 const {x,y}=project(row);
 return {x:(width-535*unit)/2+x*unit,y:(height-570*unit)/2+y*unit};
}
const sym=k=>`<i class="pano-dot p-${k}" aria-hidden="true"></i>`;
const slim=d=>d.slice(0,2)+"일 "+d.slice(-5);
function pairText(pair){
 return keyNames[pair.before]+(pair.changed?" → "+keyNames[pair.after]:" 유지");
}
function statusBlock(v,k,time,sources){
 const e=mainEvent(v);
 const label=e?eventStamp(e)+" · "+stageTitle(e):"28일 "+v.time+" "+(v.label||"소집 공고");
 const text=e?narrative(e.body):esc(v.place)+" · 이 시각까지 진행 단계를 확인할 기록이 없습니다.";
 return `<div class="pano-block">
  <h4>${slim(time)} 기준 <span>${sym(k)}${keyNames[k]}</span></h4>
  <small>${label}</small><p>${text}</p>
  <details><summary>근거 ${(e?.refs||v.refs).length}개 ${icon("down",15)}</summary>${sourceList(e?.refs||v.refs,sources,e)}</details>
 </div>`;
}
export function card(pair,{from,to},sources){
 const alt=mainEvent(pair.a)===mainEvent(pair.b);
 return `<div class="pano-card-bar"><div><h3 id="pano-card-title">${esc(displayName(pair.b))}</h3>
 <p>${esc(pair.b.city)} · ${pairText(pair)}</p></div>
 <button data-pano="back" aria-label="지도에 돌아가기">${icon("close",22)}</button></div>
 <div class="pano-text">
 ${alt?`<p class="pano-still">${slim(from)}과 ${slim(to)}의 대표 단계와 근거가 같습니다.</p>`:statusBlock(pair.a,pair.before,from,sources)}
 ${statusBlock(pair.b,pair.after,to,sources)}
 <p class="pano-note">각 시각까지의 마지막 대표 기록입니다. 추가 안건과 이후 경과는 학교 기록에서 볼 수 있습니다.</p>
 </div><div class="pano-actions"><button data-pano="copy">${icon("link",15)}비교 링크</button>
 <button data-pano="full" data-id="${pair.id}">학교 기록 전체 ${icon("arrow",16)}</button></div>`;
}

function options(times,value,earlier){
 const chosen=s=>`<option value="${s}"${s===value?" selected":""}>${slim(s)}</option>`;
 const plain=times.filter(s=>s.endsWith(":00")||s===value||s===times.at(-1));
 const key=new Set(plain);
 const extra=times.filter(s=>!key.has(s));
 return `<select aria-label="${earlier?"앞":"뒤"} 시각" id="pano-${earlier?"from":"to"}">
  <optgroup label="정시와 선택 시각">${plain.map(chosen).join("")}</optgroup>
  ${extra.length?`<optgroup label="단계가 바뀐 시각">${extra.map(chosen).join("")}</optgroup>`:""}
 </select>`;
}

// A timestamp with several simultaneous records is one step. Test the
// category after the last main record for the school at that timestamp.
export function changeCuts(rows){
 const dates=new Set();
 for(const v of rows.filter(v=>v.day===28)){
  let before="call";
  const byTime=new Map();
  for(const e of v.events){
   if(e.date>=first&&mainEvent({events:[e]}))byTime.set(e.date,e);
  }
  for(const [date,e] of byTime){
   const step={events:[e]};
   const after=keyAt({...step,band:classify(step,date)});
   if(before!==after)dates.add(date);
   before=after;
  }
 }
 return [...dates].sort();
}
const changeTag=p=>p.changed?"shift":"same";
function railButtons(data,right,only){
 const pairFor=id=>data.pairs.find(p=>p.id===id);
 return rails[right?1:0].map(id=>{
  const p=pairFor(id),name=displayName(p.b);
  const desc=name+" · "+slim(data.from)+" "+keyNames[p.before]+" → "+slim(data.to)+" "+keyNames[p.after];
  const first=`<span class="pano-signal">${sym(p.before)}<small><span class="sr">앞 </span>${keyNames[p.before]}</small></span>`;
  const next=`<span class="pano-signal second">${sym(p.after)}<small><span class="sr">뒤 </span>${keyNames[p.after]}</small></span>`;
  const label=`<span class="pano-uni"><b>${esc(miniName(p.b))}</b><span>${esc(name)}</span></span>`;
  return `<button data-pin="${id}" class="${changeTag(p)}" aria-description="${esc(desc)}" title="${esc(desc)}" aria-haspopup="dialog"${only&&!p.changed?" disabled":""}>
   ${label}${first}${icon("arrow",12)}${next}</button>`;
 }).join("");
}
function paint(data,state,moments,end,steps){
 const choices=[...new Set([...moments,state.from,state.to])].sort();
 const prev=steps.findLast(t=>t<state.to&&t>state.from),next=steps.find(t=>t>state.to);
 const totals=data.totals.map(t=>`<li>${sym(t.key)}<span>${t.name}</span><b>${t.before}${icon("arrow",12)}${t.after}</b></li>`).join("");
 return `<header class="pano-head">
   <h2 id="pano-title">두 시각 지도</h2><span>12.28 소집 41건</span>
   <div><button data-pano="poster" aria-label="저장·인쇄 · 두 시각 지도 PNG와 A4 PDF" aria-haspopup="dialog">${icon("print",17)}<span>저장·인쇄</span></button>
   <button data-pano="csv" aria-label="41건 비교 CSV 받기">${icon("download",16)}<span>CSV</span></button>
   <button data-pano="copy" aria-label="두 시각 지도 링크 복사">${icon("link",17)}<span>링크</span></button>
   <button data-pano="close" aria-label="두 시각 지도 닫기" autofocus>${icon("close",21)}</button></div>
 </header>
 <div class="pano-choose">
  <div class="pano-dates">${options(choices.filter(t=>t<state.to),state.from,true)}
  ${icon("arrow",16)}${options(choices.filter(t=>t>state.from),state.to,false)}</div>
  <div class="pano-steps">
   <button data-pano="prev" aria-label="뒤 시각을 이전 단계 변화로"${prev?"":" disabled"}>${icon("prev",17)}</button>
   <button data-pano="next" aria-label="뒤 시각을 다음 단계 변화로"${next?"":" disabled"}>${icon("next",17)}</button>
   <button data-pano="end"${state.to===end?" disabled":""}>최신</button>
  </div>
  <button data-pano="shift" aria-pressed="${state.changed}"${!data.changed?" disabled":""}>
   ${icon("check",14)}변화만 <b>${data.changed}</b></button>
 </div>
 <ul class="pano-key" aria-label="두 시각의 단계별 건수">${totals}</ul>
 <div class="pano-plot${state.changed?" filtered":""}">
   <div class="pano-rail west">${railButtons(data,false,state.changed)}</div>
   <div class="pano-land">
    <img src="./art/korea.svg" width="535" height="570" alt="대한민국 대학별 학생총회 위치">
    <svg class="pano-lines" aria-hidden="true"></svg>
    <div class="pano-count"><span>단계 변화</span><b>${data.changed}<small> / 41</small></b></div>
    <div class="pano-how">학교를 누르면<br>근거가 열립니다</div>
   </div>
   <div class="pano-rail east">${railButtons(data,true,state.changed)}</div>
 </div>
 <footer class="pano-foot">
 <p>기호와 숫자는 왼쪽부터 앞·뒤 시각의 기록입니다. 공고만은 예정과 경과 미확인, 현장은 출석·발언 등을 뜻합니다. 개회 시각이 불명확한 경우 심의가 확인된 때부터 개회·심의로 봅니다.</p>
 <p>${sig(end)} KST 확인분 · 같은 단계의 인원 변동, 후속 안건과 27일 소집된 의왕은 변화 건수에서 제외합니다.</p>
 </footer>`;
}

export function comparisonRows({pairs,from,to},{edition}){
 const one=(v,key)=>[keyNames[key],mainEvent(v)?eventStamp(mainEvent(v)):"소집 공고",mainEvent(v)?.body||""];
 return [["대학·캠퍼스","지역","앞 시각", "앞 단계","앞 근거 시점","앞 기록","뒤 시각","뒤 단계","뒤 근거 시점","뒤 기록","단계 변화","확인 기준 KST","비교 링크"],
  ...pairs.map(p=>[displayName(p.b),p.b.city,sig(from),...one(p.a,p.before),sig(to),...one(p.b,p.after),p.changed?"변화":"유지",edition.asOf,
  edition.url+panoramaHash({from,to,school:p.id})])];
}
function draw(el,data){
 const land=el.querySelector(".pano-land");
 const {width,height,top}=land.getBoundingClientRect();
 if(!width||!height)return;
 const shape=land.querySelector(".pano-lines");
 const points=Object.fromEntries(data.pairs.map(p=>[p.id,placePoint(p.b,width,height)]));
 const items=Array.from(el.querySelectorAll("[data-pin]"),button=>{
   const rect=button.getBoundingClientRect();
   const id=button.dataset.pin,west=rails[0].includes(id);
   const y0=rect.top-top+rect.height/2,x0=west?0:width;
   const {x,y}=points[id],pair=data.pairs.find(p=>p.id===id);
   const bend=Math.min(width*.08,Math.abs(x-x0)/4)*(west?1:-1);
   const line=`<path d="M${x0} ${y0} C${x0+bend} ${y0},${x-bend} ${y},${x} ${y}"/>`;
   return `<g class="${changeTag(pair)} p-${pair.after}" data-mark="${id}">${line}<circle cx="${x}" cy="${y}" r="${width>300?4:2.75}"/></g>`;
 });
 shape.setAttribute("viewBox",`0 0 ${width} ${height}`);
 shape.innerHTML=items.join("");
}


export function posterData(data,edition,current=""){
 const {from,to,changed,totals,pairs}=data;
 const base=printTarget(edition.url,current);
 const link=school=>panoramaHash({from,to,school});
 const byId=new Map(pairs.map(p=>[p.id,p]));
 let index=0;
 const groups=rails.map(ids=>ids.map(id=>{
   const p=byId.get(id);
   const point=placePoint(p.b,682,727);
   return {no:String(++index).padStart(2,"0"),name:displayName(p.b),before:p.before,after:p.after,changed:p.changed,
     x:+point.x.toFixed(2),y:+point.y.toFixed(2),url:base+link(id)};
 }));
 return {groups,totals,changed,labels:keyNames,from:sig(from),to:sig(to),at:stamp(edition.asOf),
  url:edition.url+link(),printUrl:base+link(),file:"20261228-두시각지도-"+[from,to].map(t=>t.replace(/\D/g,"")).join("-")+".png"};
}

export function wirePanorama(model,{interrupt,copy,show,writeCsv,fallback}){
 const {edition,rows,sources}=model;
 const dialog=document.querySelector("#panorama"),inside=dialog.querySelector(".pano-inner");
 const info=document.querySelector("#pano-detail"),body=info.querySelector(".pano-card");
 const end=lastAt(edition);
 const note=document.createElement("p");
 note.className="sr";note.setAttribute("role","status");dialog.append(note);
 let state,data,times,steps;
 const poster=document.createElement("dialog");
 poster.id="pano-poster";poster.setAttribute("aria-labelledby","poster-title");
 poster.innerHTML=`<div class="poster-inner">
  <div class="poster-title"><h3 id="poster-title">두 시각 지도 저장</h3>
   <button data-poster="close" aria-label="저장 창 닫기" autofocus>${icon("close",21)}</button></div>
  <p id="poster-info" role="status"></p>
  <div class="poster-tools">
   <button data-poster="png" disabled>${icon("download",17)}PNG 저장</button>
   <button data-poster="print" disabled>${icon("print",17)}A4 인쇄·PDF</button>
  </div>
  <canvas width="1" height="1" aria-label="41건 두 시각 지도 인쇄 미리보기"></canvas>
 </div>`;
 dialog.after(poster);
 const canvas=poster.querySelector("canvas"),status=poster.querySelector("#poster-info");
 const print=poster.querySelector('[data-poster="print"]'),save=poster.querySelector('[data-poster="png"]');
 const sheet=document.createElement("div");sheet.id="panorama-print";
 let active,output;
 function clearPoster(){
   active=output=null;sheet.remove();sheet.replaceChildren();
   canvas.width=canvas.height=1;canvas.hidden=true;save.disabled=print.disabled=true;
   document.documentElement.classList.remove("printing-panorama");
 }
 function closePoster(){
   if(poster.open)poster.close();
   clearPoster();
 }
 async function openPoster(){
   clearPoster();
   const view=active=posterData(data,edition,location.href);
   const art=inside.querySelector(".pano-land img");
   status.textContent="두 시각의 기록을 한 장에 담고 있습니다.";
   poster.showModal();poster.scrollTop=0;
   try{
     const [{drawPoster}]=await Promise.all([import("./panorama-print.js?v=36d19a2bbcd5"),art.decode(),
       document.fonts?.load("800 48px Story","두 시각 지도"),document.fonts?.load("650 28px Type","학생총회"),document.fonts?.load("500 28px Mono","12.28")]);
     if(active!==view||!poster.open)return;
     canvas.width=1800;canvas.height=2546;
     const ctx=canvas.getContext("2d",{alpha:false});
     const markup=drawPoster(ctx,art,view);
     sheet.innerHTML=markup;document.body.append(sheet);
     canvas.hidden=false;output=view;
     print.disabled=save.disabled=false;
     status.textContent=view.from+" → "+view.to+" · 41건 전체와 QR 코드를 담았습니다. PDF에서 학교 이름을 누르면 두 시각의 근거가 열립니다.";
   }catch{
     if(active===view)status.textContent="미리보기를 만들 수 없습니다. 지도로 돌아가 CSV를 받거나 링크를 복사해 주세요.";
   }
 }
 poster.addEventListener("cancel",e=>{e.preventDefault();closePoster();});
 poster.addEventListener("click",e=>{if(e.target===poster||e.target.closest('[data-poster="close"]'))closePoster();});
 save.onclick=()=>{
   if(!output)return;
   const link=document.createElement("a");
   try{
     link.href=canvas.toDataURL("image/png");
     if(!link.href.startsWith("data:image/png;"))throw Error("png");
     link.download=output.file;
     poster.append(link);link.click();
   }catch{status.textContent="PNG를 저장할 수 없습니다. 인쇄 창에서 PDF로 저장할 수 있습니다.";}
   finally{link.remove();}
 };
 function preparePrint(){
   if(output&&poster.open)document.documentElement.classList.add("printing-panorama");
 }
 function endPrint(){document.documentElement.classList.remove("printing-panorama");}
 window.addEventListener("beforeprint",preparePrint);
 window.addEventListener("afterprint",endPrint);
 print.onclick=()=>{
   if(!output)return;
   preparePrint();
   try{window.print();}catch{endPrint();status.textContent="인쇄 창을 열 수 없습니다. PNG로 저장해 주세요.";}
 };
 const resize=new ResizeObserver(()=>{if(dialog.open)draw(inside,data);});
 const url=()=>panoramaHash(state);
 const persist=()=>history.replaceState(history.state,"",url());
 const pin=id=>inside.querySelector('[data-pin="'+id+'"]');
 function back(write=true){
   if(info.open)info.close();
   if(write&&state.school){state.school="";persist();}
 }
 function hide(){
   if(!dialog.open)return;
   closePoster();back(false);resize.disconnect();dialog.close();
 }
 function close(){
   hide();
   if(history.state?.panorama)history.back();
   else {history.replaceState(null,"","#map");fallback();}
 }
 function preview(id,write=true){
   const p=data.pairs.find(r=>r.id===id);if(!p)return;
   state.school=id;
   if(write)persist();
   body.innerHTML=card(p,state,sources);
   if(!info.open)info.showModal();
   info.scrollTop=0;
   body.querySelector('[data-pano="back"]').focus({preventScroll:true});
 }
 function refresh(focus,write=true){
   data=panorama(model,state.from,state.to);
   if(!data.changed||state.school&&data.pairs.some(p=>p.id===state.school&&!p.changed))state.changed=false;
   if(write)persist();
   const offset=dialog.open?dialog.scrollTop:0;
   resize.disconnect();
   inside.innerHTML=paint(data,state,times,end,steps);
   if(!dialog.open)dialog.showModal();
   dialog.scrollTop=offset;
   draw(inside,data);resize.observe(inside.querySelector(".pano-land"));
   note.textContent=slim(state.from)+"부터 "+slim(state.to)+"까지 41건 중 "+data.changed+"건의 단계가 달라졌습니다.";
   if(focus){
     const el=inside.querySelector(focus);
     (el&&!el.disabled?el:inside.querySelector("#pano-to")).focus({preventScroll:true});
   }
   if(state.school)preview(state.school,false);
 }
 function visit(hash,params){
   if(hash!=="panorama")return false;
   interrupt();
   if(!times){
    steps=changeCuts(rows).filter(t=>t<=end);
    times=rangeOptions(model).filter(t=>steps.includes(t)||t.endsWith(":00")||t===end);
   }
   closePoster();back(false);state=fromSearch(params,edition);refresh("",false);
   return true;
 }
 function glow(id){
   const g=inside.querySelector("[data-mark].hot");
   if(g)g.classList.remove("hot");
   if(id){
    const mark=inside.querySelector('[data-mark="'+id+'"]');
    if(mark){mark.parentElement.append(mark);mark.classList.add("hot");}
   }
 }
 function toward(e){
   const t=e.target.closest("[data-pin]");
   if(t&&!t.disabled)glow(t.dataset.pin);
 }
 for(const name of ["pointerover","focusin"])inside.addEventListener(name,toward);
 for(const name of ["pointerout","focusout"])inside.addEventListener(name,e=>{
   const b=e.target.closest("[data-pin]");if(b&&!b.contains(e.relatedTarget))glow();
 });
 inside.addEventListener("change",e=>{
   const field=e.target;
   if(field.id==="pano-from")state.from=field.value;
   else if(field.id==="pano-to")state.to=field.value;
   else return;
   refresh("#"+field.id);
 });
 function command(e){
   if(e.target===info){back();return;}
   if(e.target===dialog){close();return;}
   const btn=e.target.closest("button");if(!btn)return;
   const {pano:act,pin:id}=btn.dataset;
   if(id){pin(id)?.focus({preventScroll:true});preview(id);return;}
   if(act==="back"){back();return;}
   if(act==="close"){close();return;}
   if(act==="full"){persist();hide();show(btn.dataset.id);return;}
   if(act==="copy"){copy(edition.url+url());return;}
   if(act==="poster"){openPoster();return;}
   if(act==="csv"){writeCsv(comparisonRows(data,model),"campus-map-"+[state.from,state.to].map(t=>t.replace(/[ :]/g,"")).join("-"));return;}
   if(act==="shift")state.changed=!state.changed;
   else if(act==="end")state.to=end;
   else if(act==="prev")state.to=steps.findLast(t=>t<state.to&&t>state.from)||state.to;
   else if(act==="next")state.to=steps.find(t=>t>state.to)||state.to;
   else return;
   refresh('[data-pano="'+act+'"]');
 }
 info.addEventListener("click",command);
 dialog.addEventListener("click",command);
 dialog.addEventListener("cancel",e=>{e.preventDefault();close();});
 info.addEventListener("cancel",e=>{e.preventDefault();back();});
 document.addEventListener("click",e=>{
   if(!e.target.closest('.pano-link')||e.metaKey||e.altKey||e.ctrlKey||e.shiftKey)return;
   e.preventDefault();
   history.pushState({panorama:true},"","#panorama");
   visit("panorama",new URLSearchParams());
 });
 return {visit,hide,location:()=>dialog.open?url():""};
}
