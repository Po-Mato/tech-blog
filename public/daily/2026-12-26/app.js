import {stations} from "./data.js";
import {CANONICAL,title,display,time,dayTitle,kind,observation,summary,windName,difference,rank,fragment,interpret} from "./model.js";
import {chart} from "./chart.js";
import {createMap} from "./map.js?v=5";

const $=id=>document.getElementById(id),all=selector=>[...document.querySelectorAll(selector)];
const state=interpret(location.hash,stations);
const last=stations[0].now.length-1;
const rangeInputs=[$("hour"),$("cursor")];
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
let timer=0,toastTimer,options=null,finder=null,flow=!reduced.matches;
let stage="map",navigation=0;
const features={};
const factories={
  cast:()=>Promise.all([import("./cast/app.js?v=19"),loadStyle("cast/cast.css?v=19")]).then(([m])=>m.cast),
  film:()=>Promise.all([import("./film/app.js?v=17"),loadStyle("film/film.css")]).then(([m])=>m.film),
  post:()=>Promise.all([import("./post/app.js"),loadStyle("post/post.css")]).then(([m])=>m.post),
  locker:()=>Promise.all([import("./locker/app.js"),loadStyle("locker/locker.css")]).then(([m])=>m.locker),
  hearth:()=>Promise.all([import("./hearth/app.js"),loadStyle("hearth/hearth.css")]).then(([m])=>m.hearth),
  base:()=>Promise.all([import("./base/app.js?v=15"),loadStyle("base/base.css?v=15")]).then(([m])=>m.base),
  aerial:()=>Promise.all([import("./aerial/app.js?v=12"),loadStyle("aerial/aerial.css")]).then(([m])=>m.aerial),
  terrain:()=>Promise.all([import("./terrain/app.js?v=11"),loadStyle("terrain/terrain.css?v=11")]).then(([m])=>m.terrain),
  compare:()=>import("./compare.js?v=5").then(m=>m.comparison),
  report:()=>import("./report.js?v=5").then(m=>m.report),
  lab:()=>import("./lab.js?v=3").then(m=>m.lab),
  replay:()=>Promise.all([import("./replay.js?v=5"),loadStyle("replay.css")]).then(([m])=>m.replay),
  tower:()=>Promise.all([import("./tower/app.js?v=9"),loadStyle("tower/tower.css?v=9")]).then(([m])=>m.tower),
  passport:()=>Promise.all([import("./passport.js?v=7"),loadStyle("passport.css")]).then(([m])=>m.passport),
  flight:()=>Promise.all([import("./flight/app.js?v=9"),loadStyle("flight/flight.css?v=9"),loadStyle("flight/hangar.css"),loadStyle("flight/review.css"),loadStyle("flight/academy.css")]).then(([m])=>m.flight)
};
function loadStyle(href){
  const previous=document.querySelector('link[href="'+href+'"]');
  if(previous?.sheet)return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const style=previous||document.createElement("link");
    style.addEventListener("load",()=>resolve(),{once:true});
    style.addEventListener("error",()=>{style.remove();reject(new Error("Style unavailable"))},{once:true});
    if(!previous){style.href=href;style.rel="stylesheet";document.head.append(style)}
  });
}
const map=await createMap(stations,id=>select({id}),openFinder);
const station=()=>stations.find(s=>s.id===state.id);
const degree=v=>display(v,"°C");
const drawChart=()=>chart($("chart"),station(),state.metric,state.hour,state.day);
const otherDay=d=>d==="now"?"prev":"now";
const $play=$("play");
const fill=(id,value)=>{$(id).textContent=value};
const clearToast=()=>{
  if(!toastTimer)return;
  clearTimeout(toastTimer);toastTimer=0;fill("toast","");
};
const tease=text=>{clearToast();fill("toast",text);toastTimer=setTimeout(clearToast,2800)};
window.addEventListener("pointerdown",clearToast,{passive:true,capture:true});
window.addEventListener("keydown",clearToast,{capture:true});
const activate=(el,pressed)=>el.setAttribute("aria-pressed",String(pressed));
const clockWord=h=>h.toString().padStart(2,"0")+"시";
function rail(){
  rangeInputs.forEach(input=>input.max=last);
  for(let h=0;h<=last;h++){
    const mark=document.createElement("i");
    if(h===last||h%4===0&&h<last-1){
      mark.className="major";
      const tick=document.createElement("span");tick.textContent=clockWord(h).slice(0,2);
      tick.style.left=(100*h/last)+"%";
      $("hours").append(tick);
    }
    $("rail").append(mark);
  }
}
function render(){
  const {hour,metric,day}=state;
  const s=station(),row=s[day][hour],peer=s[otherDay(day)][hour];
  const record=summary(stations,day,hour);
  const current=row?.[metric],base=peer?.[metric];
  const delta=base!=null&&current!=null?current-base:null;
  const prior=day==="now"?"전날":"다음 날";
  const t=dayTitle(day)+" "+clockWord(hour);
  const lead=document.createElement("strong");lead.textContent=record.freezing+"곳";
  $("lead").replaceChildren(t+", 전국 "+record.count+"곳 중 ",lead,"이 영하였어요.");
  fill("quick-compare",s.name+" · 다른 지점과 비교");
  fill("name",s.name);fill("measure",kind(metric));
  $("place").setAttribute("aria-label",s.name+" · 관측 지점 바꾸기");
  fill("value",display(current));$("unit").hidden=current==null;
  const message=$("change");
  message.parentElement.classList.toggle("flat",!delta);
  message.parentElement.classList.toggle("up",delta>0);
  if(delta==null)message.textContent=current==null?"이 시각에는 기록이 없어요":"같은 시각의 비교 자료가 없어요";
  else if(delta===0)message.textContent=prior+" 같은 시각과 같아요";
  else{
    const amount=document.createElement("b");amount.textContent=degree(Math.abs(delta));
    message.replaceChildren(prior+" 같은 시각보다 ",amount,delta<0?" 낮아요":" 높아요");
  }
  fill("other-label",metric?"기온":"체감온도");fill("other",degree(row?.[1-metric]));
  fill("dir",windName(row?.[3])||"풍속");fill("speed",display(row?.[2]," m/s"));
  fill("compare-label",dayTitle(otherDay(day))+(metric?" 체감":" 기온"));fill("compare",degree(base));
  fill("chart-title","시간별 "+kind(metric));fill("clock",time(hour));
  $("rail").style.setProperty("--pct",hour/last*100+"%");
  [...$("rail").children].forEach((bar,i)=>bar.classList.toggle("on",i<=hour));
  const spoken=s.name+" "+t+" "+kind(metric)+" "+(current==null?"기록 없음":degree(current));
  for(const input of rangeInputs){input.value=hour;input.setAttribute("aria-valuetext",spoken)}
  if(!timer)fill("spoken",spoken+" · "+message.textContent);
  $("back").disabled=hour===0;$("next").disabled=hour===last;
  all("#map-page button[data-day]").forEach(el=>activate(el,el.dataset.day===day));
  all("#map-page button[data-mode]").forEach(el=>activate(el,Number(el.dataset.mode)===metric));
  for(const a of [$("source-now"),$("station-link")])a.href=observation(day,hour);
  $("quick-cast").href="#cast/"+s.id+"/"+hour+"/"+metric+"/0";
  fill("cast-name",s.name+"의 한파");
  $("quick-base").href="#base/"+state.id+"/"+(day==="now"?26:25)+"/"+hour;
  $("quick-terrain").href="#terrain/from/"+state.id+"/"+(day==="now"?26:25)+"/"+hour+"/"+metric;
  drawChart();map.render(state);
}
function currentHash(){
  return features[stage]?.hash()??fragment(state);
}
function updateUrl(){
  const hash=currentHash();
  if(stage==="base"||stage==="map")$("sky-base").href=stage==="base"?hash:"#base/"+state.id+"/"+(state.day==="now"?26:25)+"/"+state.hour;
  if(location.hash!==hash){try{history.replaceState(null,"",hash)}catch{/* Sharing still constructs a full URL. */}}
}
function playing(on){
  clearInterval(timer);timer=0;
  $play.classList.toggle("running",on);
  $play.title=on?"재생 멈추기":"시간별 재생";$play.setAttribute("aria-label",$play.title);
  if(!on)return;
  if(state.hour===last){state.hour=0;render();updateUrl()}
  timer=setInterval(()=>{
    state.hour++;
    if(state.hour>=last)playing(false);
    render();updateUrl();
  },1050);
}
function select(change){
  playing(false);Object.assign(state,change);render();updateUrl();
}
function changeWind(enabled){
  flow=enabled;map.wind(enabled);activate($("breeze"),enabled);
  $("breeze").title=enabled?"바람 흐름 숨기기":"바람 흐름 표시";
}
function resultList(){
  const target=finder?.view??state;
  const {hour,day,metric}=target;
  const data=options?options.map(id=>stations.find(s=>s.id===id)):stations;
  const choices=data.filter(s=>!finder?.skip?.includes(s.id));
  const selected=rank(choices,target,$("keyword").value,$("sort").value);
  const suffix=metric===2?"m/s":"°C";
  fill("total",dayTitle(day)+" "+clockWord(hour)+" · "+selected.length+"곳");
  fill("column",metric===2?"풍속":kind(metric));
  const fragment=document.createDocumentFragment();
  for(const s of selected){
    const button=document.createElement("button");
    button.dataset.choose=s.id;
    if(s.id===(finder?finder.current:state.id))button.setAttribute("aria-current","true");
    const n=document.createElement("b"),v=document.createElement("span"),d=document.createElement("span");
    n.textContent=s.name;
    const diff=difference(s,hour,metric);
    v.textContent=display(s[day][hour]?.[metric],suffix);
    d.textContent=(diff>0?"+":"")+display(diff,suffix);
    if(diff)d.className=diff>0?"higher":"lower";
    button.append(n,v,d);
    button.addEventListener("click",()=>{
      $("finder").close();
      if(finder)finder.done(s.id);else select({id:s.id});
    });
    fragment.append(button);
  }
  if(!selected.length){
    const p=document.createElement("p");p.className="hint";p.textContent="일치하는 지점이 없습니다. 다른 이름으로 검색해 보세요.";fragment.append(p);
  }
  $("list").replaceChildren(fragment);$("list").scrollTop=0;
}
function openFinder(ids=null,config=null){
  playing(false);options=ids;finder=config;
  fill("search-title",config?.title??(ids?"가까운 지점 선택":"관측 지점 찾기"));
  $("keyword").value="";$("sort").value="name";resultList();$("finder").showModal();
  if(ids)$("list").querySelector("button")?.focus();else $("keyword").focus();
}
$("keyword").addEventListener("input",()=>{if(options){options=null;fill("search-title","관측 지점 찾기")}resultList()});
$("keyword").addEventListener("keydown",e=>{
  if(e.isComposing)return;
  if(e.key==="Enter"){e.preventDefault();$("list").querySelector("button")?.click()}
  if(e.key==="ArrowDown"){e.preventDefault();$("list").querySelector("button")?.focus()}
});
$("sort").onchange=resultList;
const directory=$("guide");
let folder=0;
function updateGuide(){
  const locationState=stage==="cast"?features.cast.at():state;
  const {id,day,metric,hour}=locationState;
  const date=day==="now"?26:25;
  const tuple=id+"/"+date+"/"+hour;
  $("guide-place").textContent=stations.find(s=>s.id===id).name+" · "+dayTitle(day)+" "+clockWord(hour);
  $("guide-map").href=fragment(locationState);
  $("guide-cast").href=stage==="cast"?currentHash():"#cast/"+[id,hour,metric,0].join("/");
  $("guide-base").href=stage==="cast"?"#base/"+tuple:$("sky-base").getAttribute("href");
  $("guide-terrain").href="#terrain/from/"+tuple+"/"+metric;
  $("guide-replay").href="#replay/"+tuple+"/"+metric+"/50";
  $("guide-lab").href="#lab/"+tuple;
  $("guide-report").href="#report/"+[metric,hour,hour,"low"].join("/");
  const ids=[id,...[100,108,159,184].filter(n=>n!==id)].slice(0,4);
  $("guide-compare").href="#compare/"+[date,metric,hour,ids.join(",")].join("/");
  const current=++folder;
  directory.dataset.ready="loading";
  import("./guide.js?v=14").then(({fillGuide})=>{
    if(directory.open&&current===folder)fillGuide(stations);
  }).catch(()=>{
    if(!directory.open||current!==folder)return;
    directory.dataset.ready="limited";
    $("guide-store").textContent="진행 기록을 읽지 못했어요.";
  });
}
$("guide-open").onclick=()=>{
  playing(false);
  features[stage]?.pause?.();
  directory.showModal();
  directory.scrollTop=0;
  updateGuide();
};
directory.addEventListener("click",e=>{
  const link=e.target.closest("a");
  if(!link||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
  e.preventDefault();
  directory.close();
  if(currentHash()!==link.hash)go(link.hash);
});
$("guide-about").onclick=()=>{
  directory.close();
  document.querySelector(".mast [data-about]").click();
};
window.addEventListener("storage",e=>{if(directory.open&&(!e.key||e.key.startsWith("coldmap.")))updateGuide()});
all("[data-find]").forEach(el=>el.onclick=()=>openFinder());
all("[data-about]").forEach(el=>el.onclick=()=>{playing(false);features[stage]?.pause?.();$("about").showModal();$("about").scrollTop=0});
all("[data-close]").forEach(el=>el.onclick=()=>el.closest("dialog").close());
all("dialog").forEach(d=>d.addEventListener("click",e=>{
  if(e.target!==d)return;
  const r=d.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
}));
all("#map-page button[data-mode]").forEach(el=>el.onclick=()=>select({metric:+el.dataset.mode}));
all("#map-page button[data-day]").forEach(el=>el.onclick=()=>select({day:el.dataset.day}));
all("[data-jump]").forEach(link=>link.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();select(interpret(link.hash,stations));
  $("place").focus({preventScroll:true});window.scrollTo({top:0,behavior:"instant"});
});
$("breeze").onclick=()=>changeWind(!flow);
reduced.addEventListener("change",e=>changeWind(!e.matches));
$play.onclick=()=>playing(!timer);
$("back").onclick=()=>select({hour:Math.max(0,state.hour-1)});
$("next").onclick=()=>select({hour:Math.min(last,state.hour+1)});
rangeInputs.forEach(input=>{
  input.onpointerdown=()=>playing(false);
  input.oninput=()=>select({hour:+input.value});
});
$("share").onclick=async()=>{
  playing(false);
  features[stage]?.pause?.();
  const {metric,hour,day}=state,s=station(),value=s[day][hour]?.[metric];
  const text=features[stage]?.text()??s.name+" · "+dayTitle(day)+" "+clockWord(hour)+" "+kind(metric)+" "+(value==null?"기록 없음":degree(value));
  const url=CANONICAL+currentHash();
  if(navigator.share){
    try{await navigator.share({title,text,url});return}catch(error){if(error.name==="AbortError")return}
  }
  try{await navigator.clipboard.writeText(url);tease(stage==="cast"?(url.includes("#cast/album/")?"선택한 곡부터 이어 듣는 링크를 복사했어요.":"지점과 열차 색을 담은 영상 링크를 복사했어요."):stage==="film"?"이 장면의 링크를 복사했어요. 퀴즈 기록은 포함되지 않아요.":stage==="post"?(url.includes("/v1/")?"조작 기록이 담긴 대결 링크를 복사했어요.":"우체국 코스 링크를 복사했어요."):stage==="locker"?"기록 화면 링크를 복사했어요. 내 성적은 들어 있지 않아요.":stage==="hearth"?"발전소 링크를 복사했어요.":stage==="base"?"기지 링크를 복사했어요. 내 기록은 포함되지 않아요.":stage==="aerial"?"사진관 링크를 복사했어요":stage==="tower"?"선택한 작전과 날짜의 링크를 복사했어요":stage==="lab"?"실험 설정을 담은 링크를 복사했어요":stage==="flight"?"선택한 비행 경로의 링크를 복사했어요":"선택한 지점과 시각의 링크를 복사했어요")}
  catch{
    const input=$("manual").querySelector("input");input.value=url;
    $("manual").showModal();input.focus();input.select();
  }
};
function go(change){
  const hash=typeof change==="string"?change:fragment(change);
  if(location.hash===hash)void navigate();else location.hash=hash;
}
function find(config,ids=null){openFinder(ids,config)}
async function feature(name){
  if(!features[name]){
    const make=await factories[name]();
    features[name]??=make({stations,projection:map.projection,find,go,remember:updateUrl,tease,atMap:()=>({...state})});
  }
  return features[name];
}
async function navigate(initial=false){
  clearToast();
  const hash=location.hash,current=++navigation;
  let name=hash.slice(1).split("/")[0];
  if(!Object.hasOwn(factories,name))name="map";
  playing(false);
  if(name!=="map"){
    try{await feature(name)}catch{
      if(current!==navigation)return;
      tease("화면을 열 수 없습니다. 다시 시도해 주세요.");
      name="map";
    }
  }
  if(current!==navigation)return;
  if(stage!==name)features[stage]?.close?.();
  if(stage!==name){
    const masthead=document.querySelector("h1");
    masthead.classList.toggle("sr",name!=="map");
    (name==="map"?document.querySelector("#map-page .heading"):$("main")).prepend(masthead);
  }
  stage=name;
  const sky=["base","flight","tower","passport","aerial","hearth"].includes(stage);
  const sectionTab=stage==="cast"||stage==="film"||stage==="replay"||stage==="terrain"?"map":sky||stage==="locker"||stage==="post"?"flight":stage;
  $("sky-nav").hidden=!sky;
  for(const el of all("[data-sky]")){
    if(el.dataset.sky===stage)el.setAttribute("aria-current","page");else el.removeAttribute("aria-current");
  }
  document.body.dataset.page=stage;
  for(const section of ["map",...Object.keys(factories)])$(section+"-page").hidden=section!==stage;
  for(const el of all("[data-view]")){
    if(el.dataset.view===sectionTab)el.setAttribute("aria-current","page");else el.removeAttribute("aria-current");
  }
  for(const d of all("dialog[open]"))d.close();
  map.wind(name==="map"&&flow);
  if(name==="map"){
    if(hash!=="#map")Object.assign(state,interpret(hash,stations));
    render();
    if(hash==="#map")updateUrl();
  }else features[stage].open(hash);
  if(!initial)window.scrollTo({top:0,behavior:"instant"});
  const tab=document.querySelector('[data-view="'+sectionTab+'"]');
  if(tab&&tab.parentElement.scrollWidth>tab.parentElement.clientWidth)tab.parentElement.scrollLeft=tab.offsetLeft-tab.parentElement.offsetLeft-12;
  $("sky-base").href=(stage!=="map"&&features.base?.hash())||"#base/"+state.id+"/"+(state.day==="now"?26:25)+"/"+state.hour;
  if(stage!=="cast")document.title=stage==="film"?"한파 극장 · 하루 만에 영하가 된 87곳 | "+title:stage==="post"?"바람 우체국 · 3D 낙하산 배달 게임과 친구 대결 | "+title:stage==="locker"?"내 탐사 기록 · 네 게임의 별자리와 기록 옮기기 | "+title:stage==="hearth"?"한파 발전소 · 3D 마을 난방 전략 게임 | "+title:stage==="base"?"한파 기지 · 한파 열차와 비행 기록 | "+title:stage==="aerial"?"하늘 사진관 · 한파 항공 촬영 게임 | "+title:stage==="tower"?"한파 관제탑 · 24개 항로 퍼즐 | "+title:stage==="passport"?"전국 탐사 수첩 · 한파 비행대 | "+title:stage==="terrain"?"입체 지형도 · 두 관측 지점의 한파 비교 | "+title:stage==="replay"?"한파 48시간 · 전날과 겹쳐 보기 | "+title:stage==="flight"?"한파 비행대 · 3D 비행 게임 | "+title:(stage==="map"?"":tab.textContent.replaceAll("\u00a0"," ")+" · ")+title+" | 전국 시간별 기온·체감온도 비교";
}
$("skip-content").onclick=()=>{
  $("main").focus({preventScroll:true});
  $("main").scrollIntoView({block:"start",behavior:"instant"});
};
$("quick-replay").onclick=()=>go("#replay/"+state.id+"/25/14/0");
$("quick-split").onclick=()=>go("#replay/"+state.id+"/"+(state.day==="now"?26:25)+"/"+state.hour+"/"+state.metric+"/50");
$("quick-flight").onclick=()=>go("#flight/s/"+state.id+"/"+(state.day==="now"?26:25)+"/"+state.hour);
$("quick-lab").onclick=()=>go("#lab");
$("add-city").onclick=async()=>{
  try{go((await feature("compare")).at(state))}catch{tease("비교 화면을 열 수 없습니다. 다시 시도해 주세요.")}
};
window.addEventListener("hashchange",()=>void navigate());
document.addEventListener("visibilitychange",()=>{if(document.hidden)playing(false)});
new ResizeObserver(drawChart).observe($("chart"));
rail();activate($("breeze"),flow);
await navigate(true);
if(document.fonts.status==="loading")document.fonts.ready.then(()=>{map.redraw();drawChart()});
const count=document.querySelector("[data-daily-value]");
const fitCount=()=>document.querySelector(".mast-inner").classList.toggle("many",count.textContent.length>6);
fitCount();new MutationObserver(fitCount).observe(count,{childList:true});
document.body.dataset.ready="true";
