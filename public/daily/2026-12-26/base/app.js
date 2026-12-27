import {time,observation} from "../model.js";
import {available} from "../chill.js";
import {progressFor} from "../guide.js?v=14";
import {sky,reading,entry,baseLink,focusName,deg} from "./weather.js";
import {spots} from "./controls.js";
import {chimes} from "./whistle.js";
import {stage} from "./stage.js";
import {template,icon,icons} from "./panel.js?v=15";
import {notices,details,nearby,directions,change} from "./details.js";
import {trainHash,trainEntry,pickup} from "./ride.js";
import {conductor} from "./conductor.js";

const $=id=>document.getElementById("b-"+id);
const fill=(id,t)=>$(id).textContent=t;
const pressed=(id,value)=>$(id).setAttribute("aria-pressed",String(value));
export function base({stations,find,atMap,remember,tease}){
  const app=$("app");
  app.innerHTML=template();
  let view=null,stats,weather,active=false,writing=false;
  const announce=t=>fill("live",t);
  const tour=conductor(stations);
  const audio=chimes();
  const terrain=stage({focus,announce,audio});
  function volume(on){
    if(on){
      if(!audio.on())tease("이 환경에서는 기지 소리를 켤 수 없어요.");
    }else audio.off();
    const enabled=audio.enabled();
    $("sound").title="기지 소리 "+(enabled?"끄기":"켜기");
    pressed("sound",enabled);
  }
  $("sound").onclick=()=>volume(!audio.enabled());
  const mute=()=>{
    if(active)audio.suspend(document.hidden||!!document.querySelector("dialog[open]"));
  };
  document.addEventListener("visibilitychange",mute);
  const dialogs=new MutationObserver(mute);
  for(const d of document.querySelectorAll("dialog"))dialogs.observe(d,{attributes:true,attributeFilter:["open"]});
  const hash=()=>view?.stop?trainHash(view.stop):view?baseLink(view):"#base";
  function bringUp(element=$("app"),key=false){
    if(key)element.focus({preventScroll:true});
    const box=element.getBoundingClientRect();
    if(box.top<0||box.top>=innerHeight-125)element.scrollIntoView({block:"start",behavior:"instant"});
  }
  function station(s){
    fill("place",s.place);
    $("search").setAttribute("aria-label",s.place+" · 관측 지점 바꾸기");
    pressed("d25",s.day==="prev");pressed("d26",s.day==="now");
    fill("air",deg(s.air));fill("feel",deg(s.feel));fill("wind",s.wind);
    fill("diff",change(s));
    $("diff").dataset.up=s.diff>0?"yes":"no";
    $("hour").value=s.hour;$("hour").style.setProperty("--b-value",s.hour/23*100+"%");
    $("hour").setAttribute("aria-valuetext",s.label+" · 체감온도 "+deg(s.feel));
    fill("time",time(s.hour));$("earlier").disabled=!s.hour;$("later").disabled=s.hour===23;
    $("map").href=directions(s).map;
    $("source").href=observation(s.day,s.hour);
  }
  function render({immediate=false,focusSeat=false}={}){
    const route=!!view.stop,zone=view.zone;
    const s=weather=sky(reading(stations,view));
    const shelf=notices(s,stats,tour.ticket());
    app.dataset.zone=zone;app.dataset.stop=String(view.stop||0);
    app.dataset.riding=String(route);
    $("readout").hidden=route;
    app.querySelector(".b-brief").hidden=route;
    $("ride").hidden=!route;
    $("train").hidden=route;
    fill("title",route?"한파 열차":"한파 기지");
    $("train").querySelector("span").textContent=tour.ticket().tried?"열차 "+tour.ticket().tried+"/6":"한파 열차";
    $("train").title="한파 열차 타기";
    $("plaque").hidden=!route;
    fill("arrival",route?view.stop+" · "+s.place:"");
    fill("arrival-time",time(s.hour));
    const [heading,count,tip,action,href]=shelf[zone];
    $("symbol").innerHTML=icon(icons[zone]);
    fill("here",heading);fill("number",count);fill("tip",tip);
    $("action").innerHTML=action+icon("right");$("action").href=href;
    for(const key of spots){
      fill("brief-"+key,shelf[key][1]);
      pressed("dock-"+key,zone===key);
    }
    $("parcel").hidden=route;
    const place=stations.find(item=>item.id===s.id),h=s.hour;
    const paired=available(place.prev[h])&&available(place.now[h]);
    $("parcel").href=paired?"#post/s/"+s.id+"/"+h:"#post/1";
    fill("pair",paired?s.place+" · "+time(h)+" 비교":"일부 관측 누락");
    fill("send",paired?"한 곳 배달":"첫 코스");
    $("hearth").hidden=route;
    $("hearth").href=stats.hearth.href;
    const power=stats.hearth,done=power.count+power.paired;
    fill("heat-label",power.pending?"교대 이어하기":done?"별 "+power.stars+" / 96":"첫 당직 시작");
    fill("heat-count",done?done+" / 32판 · 난방 전략":"열여섯 마을 · 난방 전략");
    fill("save-state",stats.saved?"이 브라우저의 기록":"기록은 이 탭에만 남아요");
    pressed("home",zone==="field");
    station(s);
    const proof=route?tour.draw(view.stop,focusSeat):"";
    $("compare-row").hidden=!proof;
    $("compare-row").innerHTML=proof;
    if(route)$("detail").innerHTML=tour.end?details({...view,zone:"field"},s,stats,tour.ticket(),stations):"";
    else $("detail").innerHTML=details(view,s,stats,tour.ticket(),stations)+nearby(s);
    terrain.update({...s,zone,stop:view.stop||0},stats,immediate);
    remember();
    const location=route?"한파 열차 "+view.stop+"번 "+s.label:heading+" · "+s.label;
    announce(location+" · 체감온도 "+deg(s.feel));
  }
  function select(patch){
    tour.continue();
    view={...view,stop:0,...patch};
    render();
  }
  function focus(zone){
    if(zone==="train"){goTrain();return}
    const fromPin=!!document.activeElement?.closest("#b-markers");
    const same=!view.stop&&view.zone===zone;
    if(same)$("reset").click();
    else{audio.cue("house");select({zone})}
    if(fromPin&&zone!=="field")$("dock-"+zone).focus({preventScroll:true});
    bringUp();
  }
  function showQuestion(){
    const board=$("board").getBoundingClientRect();
    const {top,bottom}=$("seat").getBoundingClientRect();
    const margin=12;
    if(bottom>innerHeight-margin){
      const offset=bottom+margin-innerHeight;
      const delta=Math.min(offset,Math.max(board.top-margin,Math.min(top-margin,offset)));
      if(delta>0)window.scrollBy({top:delta,behavior:"instant"});
    }
  }
  function ride(n,finish=false,focusSeat=true){
    if(n===0)finish=true;
    else view=pickup(n);
    if(finish){tour.summary();audio.cue("won")}
    else{tour.continue();audio.cue("stop",n)}
    render({focusSeat});
    bringUp();
    showQuestion();
  }
  function goTrain(){ride(tour.upcoming(),tour.ticket().complete)}
  function alight(){focus("field")}
  function travel(delta){
    const hour=view.hour+delta;
    if(hour>=0&&hour<=23)select({hour});
  }
  $("search").onclick=()=>{
    find({title:"기지의 관측 지점",current:view.id,view:{...view,metric:1},
      done:id=>{if(active)select({id})}});
  };
  $("d25").onclick=()=>select({day:"prev"});
  $("d26").onclick=()=>select({day:"now"});
  $("earlier").onclick=()=>travel(-1);
  $("later").onclick=()=>travel(1);
  $("hour").oninput=()=>select({hour:+$("hour").value});
  $("train").onclick=goTrain;
  $("home").onclick=alight;
  $("exit").onclick=alight;
  $("action").onclick=e=>{
    if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&e.button===0&&view.zone==="field"){
      e.preventDefault();goTrain();
    }
  };
  app.addEventListener("click",e=>{
    const target=e.target.closest("button");
    if(!target)return;
    const {bZone:zone,bStop:stop,bDay:day,bJump:jump,bOption:option}=target.dataset;
    if(zone){
      const inDetail=!!target.closest("#b-detail");focus(zone);
      if(inDetail)$("dock-"+zone).focus({preventScroll:true});
    }else if(day||jump){
      let patch={day};
      if(jump){
        const [id,hour]=jump.split("-").map(Number);
        patch={id,hour,day:"now"};
      }
      select(patch);bringUp($("app"));$("search").focus({preventScroll:true});
    }else if(stop!=null)ride(+stop);
    else if(option!=null){
      tour.respond(view.stop,+option);
      audio.cue(tour.ticket().results[view.stop-1]?"yes":"no");
      render({focusSeat:true});
      showQuestion();
    }else if(target.id==="b-repeat"){
      tour.restart();ride(1);
    }else if(target.id==="b-card"||target.id==="b-stub")void print(target);
  });
  async function print(button){
    if(writing)return;
    writing=true;button.disabled=true;
    const route=hash(),stop=view.stop,place=weather,zone=view.zone,profile=stats;
    const notes=tour.result();
    const stub=button.id==="b-stub";
    terrain.rest(true);
    try{
      const image=stub?null:terrain.shot();
      const {postcard,pass}=await import("./card.js");
      await document.fonts.ready;
      if(!active||route!==hash())return;
      if(stub)await pass(notes,route);
      else await postcard({image,s:place,zone,stats:profile,stop,notes,route});
      announce(stub?"완주 승차권을 만들었어요.":"기지 엽서를 만들었어요.");
      const sign=button.querySelector("use");
      sign.setAttribute("href","#i-checkmark");
      setTimeout(()=>sign.setAttribute("href","#i-save"),1800);
    }catch{
      tease("이미지를 만들 수 없어요. 잠시 후 다시 시도해 주세요.");
    }finally{
      terrain.rest(false);writing=false;
      if(stub||active&&$("world").dataset.renderer&&$("world").dataset.renderer!=="failed")button.disabled=false;
    }
  }
  function refresh(){
    if(!active)return;
    stats=progressFor(stations);
    render();
  }
  window.addEventListener("storage",e=>{if(!e.key||e.key.startsWith("coldmap."))refresh()});
  return {
    open(raw){
      const immediate=!active;active=true;
      view=trainEntry(raw)||entry(raw,stations,atMap());
      tour.continue();stats=progressFor(stations);
      render({immediate});
    },
    close(){active=false;volume(false);terrain.close()},
    text:()=>view.stop?"한파 열차 · "+view.stop+"번째 정거장 "+weather.place:
      focusName[view.zone]+" · "+weather.label+" 체감온도 "+deg(weather.feel),
    hash
  };
}
