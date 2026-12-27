import {CANONICAL,display,dayTitle,kind,observation,time,windName,fragment} from "../model.js";
import {available} from "../chill.js";
import {compareHash} from "../series.js";
import {get,icon,panel,num,write,toggle} from "./panel.js?v=11";
import {stage} from "./stage.js";
import {transect} from "./geo.js";
import {routes,daily,describe,missingAt,routeIndex,pickRoute,link,readRoute,forMap} from "./routes.js";
import {weatherChart,profileChart} from "./graphs.js";
import {approxM,depthLabel,at,formatKm} from "./section.js";

export function terrain({stations,find,remember,tease}){
  panel(stations);
  const lookup=new Map(stations.map(s=>[s.id,s]));
  const dialog=get("routes");
  const info=()=>({...view});
  const hash=()=>link({...view,spot:progress});
  const text=()=>describe(a,b,view);
  let view,a,b,tr,dayData,land,progress=.5;
  let live=false,saving=false,clock=0;
  const globe=stage({position:()=>progress,info,scrub,ready,seekEnd:()=>{if(live)remember()},pause:()=>playing(false)});
  const say=s=>write("status",s);
  function chart(){
    if(!live)return;
    if(land)profileChart(get("profile"),land,progress);
    if(dayData)weatherChart(get("trend"),dayData);
    globe.redraw();
  }
  const watcher=new ResizeObserver(chart);
  function scrub(next){
    if(!land)return;
    progress=next;
    const value=at(land.section,next);
    const where=a.name+"에서 "+formatKm(tr.distance*next);
    write("distance",where);write("metre",depthLabel(value));
    get("progress").value=Math.round(1000*next);
    get("progress").setAttribute("aria-valuetext",where+" · "+depthLabel(value));
    profileChart(get("profile"),land,progress);
  }
  function ready(piece,status){
    land=piece;
    get("app").dataset.terrain=status;
    get("jump").hidden=!land;get("profile").parentElement.hidden=!land;
    get("card").disabled=!land||saving;
    if(!land){
      write("scale","");write("metre","");
      write("distance",status==="error"?"지형 자료를 확인할 수 없어요.":"지형 단면 준비 중");
      return;
    }
    const {section}=land;
    write("scale","높이 "+land.exaggeration.toFixed(1)+"배");
    write("hill","단면 최고점 약 "+approxM(section.high));
    get("sea").hidden=section.low>=-5;
    write("sea","가장 깊은 곳 약 "+approxM(section.low));
    scrub(progress);
  }
  function setHourLabel(){
    write("clock",dayTitle(view.day)+" "+time(view.hour)+" · "+kind(view.metric));
    const {lower,gap}=dayData.current;
    if(gap==null)write("summary","관측값이 부족해요");
    else if(!lower)write("summary","두 곳의 값이 같아요");
    else get("summary").innerHTML=lower.name+" 쪽이 <strong>"+display(gap,"°C")+"</strong> 낮아요";
    get("hour").value=view.hour;
    get("hour").setAttribute("aria-valuetext",time(view.hour)+" · "+get("summary").textContent);
    const gaps=missingAt(dayData,a,b,view.metric);
    get("gaps").hidden=!gaps;write("gaps",gaps);
    get("hour").setAttribute("aria-describedby",gaps?"g-gaps":"g-clock");
    const best=dayData.peak[0];
    get("max").disabled=!best;
    if(best){
      const times=dayData.peak;
      const upcoming=times.find(r=>r.hour>view.hour)||best;
      const label="최대 차이 "+display(best.gap,"°C");
      const many=times.length>1;
      get("max").innerHTML='<span>'+label+'</span><b>'+time(upcoming.hour)+(many?" 등 "+times.length+"회":"")+icon("right")+'</b>';
      get("max").dataset.hour=upcoming.hour;
      get("max").title=times.map(e=>time(e.hour)).join(" · ");
    }else{write("max","비교 가능한 시각 없음");get("max").removeAttribute("title")}
    get("prev").disabled=view.hour===0;get("next").disabled=view.hour===23;
  }
  function report(s,id){
    get(id==="a"?"left":"right").querySelector("b").textContent=s.name;
    write("name-"+id,s.name);
    const row=s[view.day][view.hour];
    write("air-"+id,display(row?.[0],"°C"));
    write("feel-"+id,display(row?.[1],"°C"));
    const wind=get("wind-"+id);
    wind.textContent=row?.[2]==null?"—":windName(row[3]);
    if(row?.[2]!=null){
      const speed=document.createElement("small");
      speed.textContent=display(row[2],"m/s");wind.append(speed);
    }
  }
  function entry(){
    const id=routeIndex(view),saved=id>=0,route=routes[id];
    const index=saved?"추천 "+num(id+1)+" / "+routes.length+" · 26일 "+time(route.hour):"직접 고른 두 지점";
    write("index",index);
    write("story",saved?route.title:a.name+"에서 "+b.name+"까지");
    const valid=dayData.samples.length;
    const brief=dayTitle(view.day)+"에 두 곳의 "+kind(view.metric)+"를 함께 비교할 수 있는 시각은 "+valid+"개예요. 같은 시각을 두 날짜에서 비교해 보세요.";
    write("copy",saved?route.hint:brief);
    const chosen=saved&&view.hour===route.hour&&view.day==="now"&&view.metric===1;
    get("return").querySelector("span").textContent=chosen?"전날 같은 시각":saved?"추천 시각 보기":"추천 구간 시작";
    get("return").href=link(chosen?{...pickRoute(id),day:"prev"}:pickRoute(saved?id:0));
    const port=[a,b].find(s=>available(s[view.day][view.hour]));
    get("fly").hidden=!port;
    const photo=get("photo");
    photo.hidden=![a,b].every(s=>available(s[view.day][view.hour]));
    if(!photo.hidden)photo.href="#aerial/s/"+[a.id,b.id,view.day==="now"?26:25,view.hour].join("/");
    if(port){
      get("fly").href="#flight/s/"+port.id+"/"+(view.day==="now"?26:25)+"/"+view.hour;
      get("fly").querySelector("span").textContent=port.name+" 비행";
    }
  }
  function render(sync=true){
    const first=lookup.get(view.a),second=lookup.get(view.b);
    const changed=!tr||a!==first||b!==second;
    a=first;b=second;
    if(changed)tr=transect(a,b);
    dayData=daily(a,b,view);
    get("app").dataset.metric=view.metric;
    get("app").dataset.pair=view.a+"-"+view.b;
    write("near","직선거리 "+formatKm(tr.distance));
    toggle("date-0",view.day==="prev");toggle("date-1",view.day==="now");
    toggle("kind-0",view.metric===0);toggle("kind-1",view.metric===1);
    report(a,"a");report(b,"b");setHourLabel();entry();
    get("source").href=observation(view.day,view.hour);
    get("compare").href=compareHash({...view,ids:[a.id,b.id]});
    get("map").href=fragment({...view,id:a.id});get("map").querySelector("span").textContent=a.name+" 지도";
    if(changed)void globe.load(tr);
    chart();
    if(sync)remember();
    if(!clock)say(text());
  }
  function playing(on){
    clearInterval(clock);clock=0;
    if(on){
      globe.stop();
      if(view.hour===23){view.hour=0;render()}
      clock=setInterval(()=>{
        if(view.hour>=23){playing(false);return}
        view.hour++;render();
        if(view.hour===23)playing(false);
      },1350);
    }
    const title=on?"시간 재생 정지":"시간별 재생";
    get("auto").innerHTML=icon(on?"pause":"play");
    get("auto").setAttribute("aria-label",title);get("auto").title=title;
  }
  function pause(){playing(false);globe.stop()}
  function change(delta){
    pause();
    if(delta.a!=null||delta.b!=null)progress=.5;
    Object.assign(view,delta);render();
  }
  function choose(key){
    pause();
    const other=key==="a"?"b":"a";
    find({title:(key==="a"?"A":"B")+" 관측 지점 선택",current:view[key],skip:[view[other]],view:info(),
      done:id=>change({[key]:id})});
  }
  function plan(){
    pause();
    const idx=routeIndex(view);
    for(const el of dialog.querySelectorAll("[data-crossing]")){
      if(+el.dataset.crossing===idx)el.setAttribute("aria-current","true");else el.removeAttribute("aria-current");
    }
    dialog.showModal();dialog.scrollTop=0;
  }
  function browse(step){
    const i=routeIndex(view);
    const j=i<0?(step<0?routes.length-1:0):(i+step+routes.length)%routes.length;
    change(pickRoute(j));
  }
  async function save(){
    if(!land||saving)return;
    pause();saving=true;get("card").disabled=true;
    const packet=globe.packet(),data=info(),t=progress,tag=CANONICAL+hash();
    try{
      const [{makeCard}]=await Promise.all([import("./card.js"),document.fonts.ready]);
      if(!live||packet.land!==land||tag!==CANONICAL+hash())return;
      await makeCard(packet,data,t,tag);
      if(live)tease("지형 카드 저장을 요청했어요.");
    }catch{if(live)tease("저장하지 못했어요. 잠시 후 다시 시도해 주세요.")}
    finally{saving=false;get("card").disabled=!land}
  }
  function walk(t){
    if(!land)return;
    pause();scrub(t);globe.redraw();
  }
  get("hour").oninput=()=>change({hour:+get("hour").value});
  get("progress").onchange=()=>remember();
  get("progress").oninput=()=>walk(+get("progress").value/1000);
  get("hill").onclick=()=>{walk(land.section.point);remember()};
  get("sea").onclick=()=>{walk(land.section.trough);remember()};
  get("left").onclick=()=>choose("a");get("right").onclick=()=>choose("b");
  get("flip").onclick=()=>change({a:b.id,b:a.id});
  get("kind-0").onclick=()=>change({metric:0});get("kind-1").onclick=()=>change({metric:1});
  get("date-0").onclick=()=>change({day:"prev"});get("date-1").onclick=()=>change({day:"now"});
  get("prev").onclick=()=>change({hour:view.hour-1});get("next").onclick=()=>change({hour:view.hour+1});
  get("auto").onclick=()=>playing(!clock);
  get("max").onclick=()=>change({hour:+get("max").dataset.hour});
  get("prior").onclick=()=>browse(-1);get("more").onclick=()=>browse(1);
  get("plan").onclick=plan;get("card").onclick=save;
  get("close").onclick=()=>dialog.close();
  dialog.addEventListener("click",e=>{
    const card=e.target.closest("[data-crossing]");
    if(card&&!e.altKey&&!e.shiftKey&&!e.metaKey&&!e.ctrlKey){
      e.preventDefault();dialog.close();change(pickRoute(+card.dataset.crossing));
      return;
    }
    if(e.target===dialog){
      const box=dialog.getBoundingClientRect();
      if(e.clientX<box.left||e.clientY<box.top||e.clientX>box.right||e.clientY>box.bottom)dialog.close();
    }
  });
  const visibility=()=>{if(document.hidden)pause()};
  function open(raw){
    pause();live=true;
    view=readRoute(raw,stations)||pickRoute(0);
    if(raw.startsWith("#terrain/from/")){
      const parsed=/^#terrain\/from\/(\d{2,3})\/(26|25)\/(\d{1,2})\/([01])$/.exec(raw);
      if(parsed&&+parsed[3]<24)view=forMap({id:+parsed[1],day:parsed[2]==="26"?"now":"prev",hour:+parsed[3],metric:+parsed[4]},stations);
    }
    progress=view.spot??.5;
    if(view.spot!=null){
      get("app").setAttribute("data-profile","");
      get("section").setAttribute("aria-expanded","true");
    }
    globe.open();render();
    if(land)scrub(progress);
    watcher.observe(get("profile"));watcher.observe(get("trend"));
    document.fonts.ready.then(chart);
    document.addEventListener("visibilitychange",visibility);
  }
  function close(){
    live=false;pause();
    if(dialog.open)dialog.close();
    watcher.disconnect();globe.close();tr=land=null;
    document.removeEventListener("visibilitychange",visibility);
  }
  return {open,close,hash,text,pause};
}
