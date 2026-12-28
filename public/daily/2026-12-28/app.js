import {wirePanorama} from "./panorama.js?v=a0f61ebceff0";
import {wireNight} from "./night.js?v=86d7196b3d1f";
import {wireFinder} from "./finder.js?v=57a90b94d3ae";
import {wireTrace} from "./samples.js?v=be049a8cbe42";
import {wireSheet} from "./sheet.js?v=f6796d962424";
import {wireSwitch} from "./exchange.js?v=ed8860fd87a8";
import {wireEdition} from "./edition.js?v=11198af53259";
import {wireCalendar} from "./calendar.js?v=941f6f5516a3";
import {wireProxy} from "./proxy.js?v=987d67c4e225";
import {wireColleges} from "./college.js?v=39fbd297b31d";
import {wireScale} from "./scale.js?v=9fd25c4fc536";
import {wireMotions} from "./motions.js?v=abe6dfa694f3";
import {wireLog} from "./newslog.js?v=ec18a2201db3";
import {eventStamp} from "./history.js?v=9b6d66588014";
import {model} from "./data.js?v=0fabec2de671";
import {mark,timeSpots,scheduleFor,frontPage,clockPose,displayName,quorum,phase,mainEvent,stamp,decorate,matches,csvSource} from "./logic.js?v=47810760375a";
import {icon,esc,tag,detail,artwork} from "./design.js?v=dc746c51ce91";
import {channels,broadcastList,channelCsv} from "./broadcast.js?v=79046a3801c1";
import {clusters,mapFigure,regionName} from "./atlas.js?v=8e377e925f1b";
import {startGame} from "./game.js?v=295fe0f9a7d9";
import {wireTape,wireHeadlines} from "./ribbon.js?v=6f8ebb00bcfc";
import {startFolio} from "./folio.js?v=e1518a62c8fb";
import {startCompare} from "./compare.js?v=326278d7d774";

const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)];
const {sources,edition}=model;
const rows=model.rows.map(decorate);
const stations=channels(rows,sources);
const byId=id=>rows.find(v=>v.id===id);
const slots=[frontPage(rows,edition),...timeSpots(rows).map(({at,rows:list},i)=>({
 at,time:at,when:at,href:i?"#board?slot="+at:"#row-knut",...scheduleFor(at,list.length)
}))];
const records=new Map(all(".record").map(d=>[d.dataset.id,d]));
const fields=["q","slot","area","type"];
const dialog=$("#detail");
const key=k=>"belfry-dec28."+k;
const storage={
 get(k){try{return JSON.parse(localStorage.getItem(key(k)));}catch{return null;}},
 set(k,val){try{localStorage.setItem(key(k),JSON.stringify(val));return true;}catch{return false;}},
 remove(k){try{localStorage.removeItem(key(k));}catch{}}
};
const store=storage.get("saved");
const saved=new Set(Array.isArray(store)?store.filter(byId):[]);
const refreshHeadlines=wireHeadlines(rows,saved);
let saveOnly=false,mode="time",group="",shown=rows,scene=0,auto=0,notice=0;
const compare=startCompare(rows,jump);
const openColleges=wireColleges(model,jump);
const proxy=wireProxy(model,{jump,copy});
const restart=startGame($("#game"),model,storage);
const folio=startFolio(model,{jump,show,copy,getSaved:()=>[...saved],getVisible:()=>shown.map(v=>v.id)});
const sheet=wireSheet(model,{jump,copy,interrupt:()=>{stop();night.hide();trace.hide();tape.hide();ledger.hide();motions.hide();}});
const tape=wireTape(model,{jump,copy,interrupt:()=>{stop();night.hide();trace.hide();sheet.hide();ledger.hide();motions.hide();}});
const ledger=wireLog(model,{jump,copy,writeCsv,interrupt:()=>{stop();night.hide();trace.hide();sheet.hide();tape.hide();motions.hide();}});
const motions=wireMotions(model,{jump,copy,writeCsv,toast,interrupt:()=>{stop();night.hide();trace.hide();sheet.hide();tape.hide();ledger.hide();}});
const trace=wireTrace(model,{jump,copy,writeCsv,interrupt:()=>{stop();night.hide();sheet.hide();tape.hide();ledger.hide();motions.hide();}});
const night=wireNight(edition,{copy,interrupt(){
 stop();trace.hide();sheet.hide();tape.hide();ledger.hide();motions.hide();
}});
const panorama=wirePanorama(model,{show,copy,writeCsv,interrupt(){stop();tape.stop();},fallback(){changeView("map",true);}});
const voteScale=wireScale(model,{show,copy,writeCsv,interrupt(){stop();tape.stop();},fallback(){
 history.replaceState(null,"","#results?view=rates");motions.visit("results",new URLSearchParams("view=rates"));
}});
const exchange=wireSwitch(model,{storage,jump,copy,notify:message=>notify(message),interrupt(){stop();tape.stop();}});
function toast(message){
 clearTimeout(notice);
 $("#toast").textContent=message;
 $("#toast").classList.add("show");
 notice=setTimeout(()=>$("#toast").classList.remove("show"),2300);
}
function jump(id){
 const el=document.getElementById(id);
 if(!el)return;
 el.scrollIntoView({block:"start"});
}
function stop(){
 clearInterval(auto);auto=0;
 $("#play span").innerHTML=icon("play",15);
 $("#play b").textContent="자동 재생";
 $("#play").setAttribute("aria-pressed","false");
 $("#play").setAttribute("aria-label","자동 재생 · 시간 순으로");
 $("#story").setAttribute("aria-live","polite");
}
function paint(period){
 const vista=$(".vista");
 let el=$('.painting[data-paint="'+period+'"]');
 if(!el){
   vista.insertAdjacentHTML("afterbegin",artwork(period));
   el=vista.firstElementChild;
 }
 const img=el.querySelector("img");
 const apply=()=>{
  if(slots[scene].period!==period)return;
  $(".scene").dataset.period=period;
 };
 if(img.complete&&img.naturalWidth)apply();
 else {img.onload=apply;img.onerror=()=>toast("삽화를 불러오지 못했습니다. 시각과 기록은 그대로 볼 수 있습니다.");}
}
function setScene(i,{center=true}={}){
 tape.stop();
 scene=(i+slots.length)%slots.length;
 const {at,time,when,title,line,copy,cta,period,href}=slots[scene];
 const [h,m]=clockPose(time);
 paint(period);
 $("#hour").setAttribute("transform","rotate("+h+")");
 $("#minute").setAttribute("transform","rotate("+m+")");
 $("#story h2").innerHTML=esc(title)+"<br>"+esc(line);$("#story p").textContent=copy;
 $("#read span").textContent=cta;$("#read").href=href;
 $("#moment").innerHTML=when+"<small>"+(scene===0?"기준":scene===1?"께 · 표결":"공고")+"</small>";
 all("[data-at]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.at===at));
 const selected=$('[data-at="'+at+'"]');
 const rail=$(".rail");
 if(center)rail.scrollLeft=selected.offsetLeft-(rail.clientWidth-selected.offsetWidth)/2;
}
function step(n){stop();setScene(scene+n);}
$("#play").onclick=()=>{
 if(auto){stop();return;}
 $("#play span").innerHTML=icon("pause",14);
 $("#play b").textContent="일시 정지";
 $("#play").setAttribute("aria-pressed","true");
 $("#play").setAttribute("aria-label","일시 정지 · 자동 재생");
 $("#story").setAttribute("aria-live","off");
 setScene(scene+1);
 auto=setInterval(()=>{if(scene===slots.length-1)stop();else setScene(scene+1);},7500);
};
$("#prev").onclick=()=>step(-1);
$("#next").onclick=()=>step(1);
$(".rail").onclick=e=>{
 const btn=e.target.closest("[data-at]");if(!btn)return;
 stop();setScene(slots.findIndex(s=>s.at===btn.dataset.at));
};
$(".rail").onkeydown=e=>{
 const n={ArrowLeft:-1,ArrowRight:1,Home:-scene,End:slots.length-scene-1}[e.key];
 if(n==null)return;
 e.preventDefault();step(n);$('.beat[aria-pressed="true"]').focus({preventScroll:true});
};
$("#read").href=slots[0].href;
$("#read span").textContent=slots[0].cta;
$("#read").onclick=e=>{
 stop();
 if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
 e.preventDefault();
 if(!scene){
   if(location.hash!==slots[0].href)history.pushState(null,"",slots[0].href);
   syncLocation();return;
 }
 if(scene===1)return show("knut");
 reset(false);$("#slot").value=slots[scene].at;mode="time";refresh();jump("board");
};
document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
const observer="IntersectionObserver" in window?new IntersectionObserver(([e])=>{if(!e.isIntersecting&&auto)stop();}):null;
observer?.observe($(".scene"));
function updateSaved(){
 refreshHeadlines();
 all('[data-action="save"]').forEach(b=>{
  const on=saved.has(b.dataset.id);
  const label=on?"저장됨":"저장";
  b.innerHTML=icon("bookmark",15)+label;
  if(b.classList.contains("channel-save"))b.setAttribute("aria-label",displayName(byId(b.dataset.id))+" "+label);
  b.setAttribute("aria-pressed",on);
 });
 $("#saved-count").textContent=saved.size;
 $("#saved").setAttribute("aria-pressed",saveOnly);
}
function state(){return Object.fromEntries(fields.map(k=>[k,$("#"+k).value.trim()]));}
function filteredUrl(){
 const params=new URLSearchParams();
 for(const [k,v] of Object.entries(state()))if(v)params.set(k,v);
 if(group)params.set("place",group);
 if(saveOnly||picked)params.set("pick",shown.map(v=>v.id).join(","));
 return edition.url+"#"+(mode==="time"?"board":mode)+(params.size?"?"+params:"");
}
let picked=null;
function refresh(){
 const filters=state();
 const help=$("#agenda-help");
 help.hidden=!["pending","covered"].includes(filters.type);
 if(!help.hidden){
   help.querySelector("b").textContent=filters.type==="pending"?"다른 안건 일부 미확인":"다른 안건까지 확인";
   help.querySelector("span").textContent=filters.type==="pending"
      ?"28일 소집된 총회 중 주요 안건은 의결됐고, 다른 안건의 결과가 남은 곳입니다. 가결·부결 표시는 주요 안건 기준입니다."
      :"28일 소집된 총회 중 공고에 실린 다른 안건까지 의결 결과를 확인한 곳입니다.";
 }
 const airing=mode==="broadcast";
 const filtered=rows.filter(v=>(!airing||stations.has(v.id))&&(!picked||picked.includes(v.id))&&(!saveOnly||saved.has(v.id))&&matches(v,filters));
 const g=clusters.find(g=>g.id===group);
 if(!g||!filtered.some(v=>g.ids.includes(v.id))||mode!=="map")group="";
 shown=group?filtered.filter(v=>g.ids.includes(v.id)):filtered;
 const on=new Set(shown.map(v=>v.id));
 for(const [id,el] of records){el.hidden=!on.has(id);}
 const mapped=mode==="map";
 $("#boardTitle").textContent=mapped?"전국 지도":airing?"중계 원문":"전국 시간표";
 $("#records").hidden=airing&&!!shown.length;
 $("#air-list").hidden=!airing;
 $("#air-list").innerHTML=airing?broadcastList(shown,stations,edition):"";
 $("#csv").innerHTML=icon("download",16)+(airing?"중계 CSV":"시간표 CSV");
 $("#board").classList.toggle("mapped",mapped);
 $("#board").classList.toggle("airing",airing);
 $("#map").hidden=!mapped;
 if(mapped)$("#map").innerHTML=mapFigure(filtered,group);
 all("button[data-view]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.view===mode));
 const changed=!!(group||saveOnly||picked||Object.values(filters).some(Boolean));
 $("#count").textContent=(group?regionName(g,filtered)+" ":filters.type.startsWith("stage-")?"28일 ":changed?"선택 ":airing?"중계 ":"전체 ")+shown.length+"건"+(picked?" · 공유 목록":"");
 $("#reset").hidden=!changed;
 $("#empty").hidden=shown.length>0;
 $("#empty-help").textContent=saveOnly&&!saved.size?"학교 이름을 누른 뒤 ‘저장’을 누르면 여기에 모아 볼 수 있습니다.":airing?"해당 조건의 중계 원문을 찾지 못했습니다. 시간표나 지도에서 전체 공고를 볼 수 있습니다.":"검색어를 짧게 입력하거나 필터를 초기화해 보세요.";
 $("#calendar").disabled=$("#csv").disabled=$("#print").disabled=$("#permalink").disabled=!shown.length;
 updateSaved();
}
function reset(shouldRefresh=true){
 fields.forEach(k=>$("#"+k).value="");
 group="";picked=null;saveOnly=false;
 if(shouldRefresh)refresh();
}
function changeView(view,scroll){
 stop();mode=view;group="";refresh();
 if(scroll)jump("board");
}
fields.forEach(k=>$("#"+k).addEventListener("input",()=>{group="";refresh();}));
$("#reset").onclick=()=>reset();
$("#saved").onclick=()=>{saveOnly=!saveOnly;group="";refresh();};
$("#map").onclick=e=>{
 const btn=e.target.closest("[data-group]");if(!btn)return;
 group=group===btn.dataset.group?"":btn.dataset.group;
 refresh();
 if(group&&matchMedia("(max-width: 860px)").matches)jump("records");
 else $("#map").querySelector('[data-group="'+btn.dataset.group+'"]')?.focus({preventScroll:true});
};
// Returning from a panel should restore the user's actual filter and scroll
// position, even when the address still contains an older shared selection.
let panelParent=null,frontOpener=null;
function show(id,push=true){
 const v=byId(id);if(!v)return;
 stop();
 if(push&&location.hash!=="#school/"+id){
   if(dialog.open)history.replaceState(history.state,"","#school/"+id);
   else {panelParent=location.hash;history.pushState({panel:true},"","#school/"+id);}
 }
 const index=rows.indexOf(v);
 $("#panel").innerHTML=`<div class="panel-head"><div><small>${mark(v)}${v.day===27?"께 · 표결":" · "+(v.label||"소집 공고")} ${tag(v,edition.asOf)}</small>
 <h2 id="detailTitle">${esc(displayName(v))}</h2></div><button id="close" aria-label="닫기">${icon("close",24)}</button></div>
 <div class="panel-actions toolrow"><button data-action="save" data-id="${id}">저장</button><button data-action="compare" data-id="${id}">${icon("compare",16)}비교</button>
 <button data-action="copy" data-id="${id}">${icon("link",15)}링크 복사</button><button data-action="calendar" data-id="${id}" aria-haspopup="dialog">${icon("calendar",16)}달력</button><button data-action="page" data-id="${id}">${icon("page",15)}1면 만들기</button></div>
 ${detail(v,sources)}
 <p class="fine">${stamp(edition.asOf)} 한국 시각 기준 · 공고 시각과 실제 개회 시각은 다를 수 있습니다.</p>
 <div class="panel-nav"><button data-action="open" data-id="${rows[(index+rows.length-1)%rows.length].id}">${icon("prev",14)} 이전</button><span class="mono">${index+1} / ${rows.length}</span>
 <button data-action="open" data-id="${rows[(index+1)%rows.length].id}">다음 ${icon("next",14)}</button></div>`;
 updateSaved();
 if(!dialog.open){dialog.showModal();document.body.classList.add("locked");}
 $("#close").onclick=closeDetail;
 $("#close").focus({preventScroll:true});
 dialog.scrollTop=0;
}
function dismiss(){
 if(dialog.open)dialog.close();
 document.body.classList.remove("locked");
}
function closeDetail(){
 dismiss();
 // Removing a saved school while reading its panel may replace its link.
 if(frontOpener&&!frontOpener.isConnected){
   const replacement=$("#front-items [data-id="+frontOpener.dataset.id+"]")||$('[data-digest][aria-pressed="true"]');
   replacement?.focus({preventScroll:true});
 }
 frontOpener=null;
 if(location.hash.startsWith("#school/")){
   if(history.state?.panel)history.back();
   else history.replaceState(null,"",location.pathname+location.search);
 }
}
dialog.addEventListener("cancel",e=>{e.preventDefault();closeDetail();});
dialog.addEventListener("click",e=>{if(e.target===dialog)closeDetail();});
const notify=(message)=>{
 const toastEl=$("#toast");
 const destination=dialog.open?dialog:$("#vote-scale[open]")||$("#pano-detail[open]")||$("#panorama[open]")||document.body;
 if(toastEl.parentElement!==destination)destination.append(toastEl);
 toast(message);
};
async function copy(text){
 try{await navigator.clipboard.writeText(text);notify("링크를 복사했습니다.");}
 catch{window.prompt("링크를 선택해 복사하세요.",text);}
}
$("#permalink").onclick=()=>copy(filteredUrl());
wireEdition(edition,()=>voteScale.location()||panorama.location()||night.location()||trace.location()||proxy.location()||sheet.location()||ledger.location()||tape.location()||motions.location()||
  (mode==="broadcast"||location.hash.startsWith("#map")||location.hash.startsWith("#board")?
   new URL(filteredUrl()).hash:"#report"));
document.addEventListener("click",e=>{
 const el=e.target.closest("a,button");if(!el)return;
 const {view,action,id,find}=el.dataset;
 if(find){
   const field=document.getElementById(find);
   field.closest(".filters,.log-filters").scrollIntoView({block:"start"});
   field.focus({preventScroll:true});
   return;
 }
 if(view){
  e.preventDefault();changeView(view,el.tagName==="A");return;
 }
 if(!action)return;
 if(action==="reset")reset();
 if(action==="open"){
   e.preventDefault();
   if(!dialog.open)frontOpener=el.closest("#front-items")?el:null;
   show(id);
 }
 if(action==="evidence"||action==="agenda"){
   const target=el.closest(".brief").querySelector('[data-history="'+el.dataset.index+'"]');
   if(target){
     target.focus({preventScroll:true});
     if(dialog.open){
      const offset=target.getBoundingClientRect().top-$("#detail .panel-head").getBoundingClientRect().bottom-16;
      dialog.scrollTop+=offset;
     }else target.scrollIntoView({block:"start"});
   }
 }
 if(action==="calendar"){stop();tape.stop();openCalendar([byId(id)]);}
 if(action==="copy")copy(edition.url+"#school/"+id);
 if(action==="page"){
  stop();tape.stop();
  if(dialog.open){panelParent=null;dismiss();history.replaceState(null,"","#paper/"+id);}
  folio.collect((id||"").split(","));
 }
 if(action==="attendance"){
   const hash="#attendance/"+id;
   if(dialog.open){panelParent=null;dismiss();history.replaceState(null,"",hash);}
   else if(location.hash!==hash)history.pushState(null,"",hash);
   trace.open(id);
 }
 if(action==="basis"){
  const hash="#basis/"+id;
  if(dialog.open){panelParent=null;dismiss();history.replaceState(null,"",hash);}
  else if(location.hash!==hash)history.pushState(null,"",hash);
  goBasis(id);
 }
 if(action==="basis-link")copy(edition.url+"#basis/"+id);
 if(action==="collapse-basis"){
  $("#basis").open=false;
  $("#basis summary").focus({preventScroll:true});jump("basis");
 }
 if(action==="proxy"){
  if(dialog.open){panelParent=null;dismiss();history.replaceState(null,"","#proxy");}
  else if(location.hash!=="#proxy")history.pushState(null,"","#proxy");
  stop();tape.stop();proxy.open();
 }
 if(action==="colleges"){
   if(dialog.open){panelParent=null;dismiss();history.replaceState(null,"","#colleges");}
   openColleges();
 }
 if(action==="compare"){
  if(dialog.open){panelParent=null;dismiss();history.replaceState(null,"","#compare");}
  compare(id);
 }
 if(action==="save"){
   if(saved.has(id))saved.delete(id);else saved.add(id);
   if(saveOnly)refresh();else updateSaved();
   if(!el.isConnected&&el.classList.contains("channel-save"))$("#saved").focus({preventScroll:true});
   const success=storage.set("saved",[...saved]);
   notify(success?(saved.has(id)?"이 브라우저에 저장했습니다.":"저장을 해제했습니다."):"현재 화면에서만 저장됩니다.");
 }
});
$("#forget").onclick=()=>{
 if(!confirm("저장한 학교와 두 게임의 진행 상황을 이 브라우저에서 지울까요?"))return;
 ["saved","desk3"].forEach(k=>storage.remove(k));
 saved.clear();saveOnly=false;refresh();restart();exchange.clear();notify("이 작품의 저장 기록을 지웠습니다.");
};
const openCalendar=wireCalendar(edition,download);
$("#calendar").onclick=()=>{stop();tape.stop();openCalendar(shown);};
$("#print").onclick=()=>{document.documentElement.classList.remove("printing-folio","printing-motions","printing-sheet");window.print();};
const cell=value=>'"'+String(value??"").replaceAll('"','""')+'"';
$("#csv").onclick=()=>{
 if(mode==="broadcast")return writeCsv(channelCsv(shown,stations,edition),"campus-broadcasts-20261228");
 const cols=["대학","캠퍼스","지역","소집일","공고 시각","시각 구분","장소","개회 기준","확인 단계","최근 출석 등","출석 시점 또는 보도 시점","인원 구분","공고·보도상 안건 요약","주요 안건","투표 수","찬성","반대","기권","무효","비고","확인 기준 KST","원문","그 외","표수 대조 중","기권·무효 합계"];
 const lines=[cols,...shown.map(v=>{
   const main=mainEvent(v),vote=main?.vote;
   const count=v.events.filter(e=>e.attendance!=null).at(-1);
   return [v.name,v.campus,v.area,"2026-12-"+v.day,v.time,v.label||"소집",v.place,quorum(v),phase(v,edition.asOf),count?.attendance,count?eventStamp(count):"",count?(count.basis||"출석")+(count.estimated?" 추산":""):"",v.agenda?.items.join(" / "),main?.agenda,vote?.total,vote?.yes,vote?.no,vote?.abstain,vote?.invalid,
    v.description+" "+v.events.map(e=>e.body).join(" "),edition.asOf,[...new Set(v.refs.concat(v.events.flatMap(e=>e.refs)))].map(k=>csvSource(sources[k])).join(" "),vote?.other,main?.review?"대조 중":"",vote?.abstainInvalid];
 })];
 writeCsv(lines,"campus-clock-20261228");
};
function writeCsv(lines,name){
 const blob=new Blob(["\ufeff"+lines.map(row=>row.map(cell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"});
 download(blob,name+".csv");
}
function download(blob,name){
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
function goBasis(id){
 const panel=$("#basis"),card=id&&byId(id)?.disputed&&document.getElementById("basis-"+id);
 panel.open=true;
 requestAnimationFrame(()=>{
   (card||panel).scrollIntoView({block:"start"});
   (card||panel.querySelector("summary")).focus({preventScroll:true});
 });
}
function syncLocation(initial=false){
 if($("#calendar-file").open)$("#calendar-file").close();
 const [hash,query=""]=location.hash.slice(1).split("?",2);
 if(hash!=="panorama")panorama.hide();
 if(hash!=="scale"&&!hash.startsWith("scale/"))voteScale.hide();
 if(hash.startsWith("school/")&&byId(hash.slice(7))){show(hash.slice(7),false);return;}
 if(dialog.open)dismiss();
 const restore=!initial&&(voteScale.restore(hash)||panelParent===location.hash);
 panelParent=null;
 if(voteScale.visit(hash,new URLSearchParams(query))||panorama.visit(hash,new URLSearchParams(query))||restore||night.visit(hash,new URLSearchParams(query))||trace.visit(hash,new URLSearchParams(query))||sheet.visit(hash,new URLSearchParams(query))||exchange.visit(hash)||folio.visit(hash)||tape.visit(hash,new URLSearchParams(query))||ledger.visit(hash,new URLSearchParams(query))||motions.visit(hash,new URLSearchParams(query)))return;
 if(hash==="basis"||hash.startsWith("basis/")){goBasis(hash.slice(6));return;}
 if(hash==="proxy"){stop();tape.stop();proxy.open(new URLSearchParams(query).get("forms"));return;}
 if(hash==="colleges"){openColleges();return;}
 if(hash==="board"||hash==="map"||hash==="broadcast"){
  const params=new URLSearchParams(query);
  reset(false);
  for(const k of fields){
   const v=params.get(k)||"",el=$("#"+k);
   if(k==="q")el.value=v.slice(0,72);else if(Array.from(el.options).some(o=>o.value===v))el.value=v;
  }
  if(params.has("pick"))picked=params.get("pick").split(",").filter(byId);
  mode=hash==="board"?"time":hash;group=params.get("place")||"";
  refresh();requestAnimationFrame(()=>jump("board"));
 }else if(hash.startsWith("row-")&&records.has(hash.slice(4))){
  const record=records.get(hash.slice(4));
  if(mode==="broadcast")mode="time";
  if(record.hidden||$("#records").hidden||$("#board").classList.contains("airing"))reset();
  record.open=true;requestAnimationFrame(()=>jump(hash));
 }
}
const finder=wireFinder(rows,edition,saved,{
 interrupt(){stop();tape.stop();},
 show,
 map(query){
   const next="#map"+(query?"?"+new URLSearchParams({q:query}):"");
   if(next!==location.hash)history.pushState(null,"",next);
   syncLocation();
 }
});
window.addEventListener("hashchange",()=>{finder.close();syncLocation(false);});
refresh();
document.documentElement.classList.add("ready");
syncLocation(true);
