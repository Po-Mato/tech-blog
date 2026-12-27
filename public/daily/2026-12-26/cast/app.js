import {title} from "../model.js";
import {tag,read,readings,describe,source,mapLink,second,stamp} from "./story.js";
import {el,panel,press} from "./panel.js";
import {compose} from "./reel.js";
import {calendar} from "./calendar.js";
import {preview} from "./player.js?v=18";
import {files} from "./exports.js";
import {melody,timing,atTime} from "./notes.js";
import {keyboard} from "./keyboard.js";

export function cast({stations,find,tease,remember,atMap}){
  const root=el("app");
  root.innerHTML=panel();
  const paint=[...root.querySelectorAll("[data-cs-paint]")];
  const scenes=[...el("cuts").querySelectorAll("button")];
  let active=false,state,story,render,previousMetric=1;
  const score=keyboard(t=>player.from(t));
  let showing;
  let book;
  const player=preview(tease,(t,running,sound)=>{
    if(!active||!story?.music)return;
    score.cursor(t);
    book?.cue(t,running,sound);
    if(showing!==atTime(t))align(atTime(t));
  }),exporter=files();
  const updateWeek=calendar(stations,hour=>change({hour},false,true),id=>change({id},!!story.music));
  const pause=()=>player.pause();
  const hash=()=>tag(state);
  const text=()=>describe(story);
  // The music link describes a complete day. Map, postcard, source links
  // and weekly comparison all follow the currently displayed pair of notes.
  function align(hour){
    showing=hour;
    el("map").href=mapLink(story,hour);
    el("compare").href="#replay/"+story.id+"/26/"+hour+"/"+story.metric+"/50";
    el("prev").href=source(25,hour);el("now").href=source(26,hour);
    updateWeek({...story,hour});
  }
  function refresh(t){
    const current=story;
    render?.dispose();
    try{
      if(!el("canvas").getContext("2d"))throw new Error("Canvas unavailable");
      render=compose(current);player.set(render,t,current.music?melody(current.id):undefined);
      root.dataset.ready="yes";
    }catch{
      render?.dispose();render=null;player.set(null,t,current.music?melody(current.id):undefined);root.dataset.ready="text";
    }
    if(document.fonts?.status==="loading"){
      document.fonts.ready.then(()=>{
        if(active&&story===current&&render)render(el("canvas"),player.position());
      });
    }
  }
  function change(patch,keep=false,fromTable=false){
    pause();
    state={...state,...patch};
    story=readings(stations,state);
    const {name,hour,metric,train}=story;
    const music=!!story.music;
    el("app").classList.toggle("cs-music",music);
    for(const k of ["kind","list","choose-hour"])el(k).hidden=music;
    el("start").hidden=el("score").hidden=!music;
    press(el("report"),!music);press(el("music"),music);
    if(music)score.set(story.site);
    el("name").textContent=name;el("place").setAttribute("aria-label",name+" · 관측 지점 선택");
    el("hour").value=hour;
    press(el("feel"),metric===1);press(el("temp"),metric===0);
    paint.forEach((b,i)=>press(b,i===train));
    for(const [i,button] of scenes.entries()){
      const [a,b,c]=story.notes[i];
      button.querySelector("b").textContent=a;
      button.querySelector("strong").textContent=b;
      button.querySelector("small").textContent=c;
    }
    const first=story.lows[0];
    el("shortcut").textContent="최저 "+stamp(first)+(first===hour?"":" 선택");
    el("cold").disabled=first===hour;
    el("summary").textContent=text();
    document.title=name+(music?" · 기온 오르골 | ":" · 우리 동네 16초 | ")+title;
    const t=keep?player.position():music&&fromTable?timing(hour,0):0;
    align(music?atTime(t):hour);
    refresh(t);
    remember();
  }
  for(const event of ["pointerdown","focusin"])el("calendar").addEventListener(event,pause);
  el("start").onclick=()=>player.from(0);
  el("paper").onclick=async()=>{
    const original=story;
    if(!active||!original.music||book?.visible())return;
    pause();
    try{
      const {folio}=await import("./folio.js");
      if(!active||original!==story||document.querySelector("dialog[open]"))return;
      book??=folio(player,stations,id=>{change({id},true);return story});
      book.open(original);
    }catch{tease("악보를 불러올 수 없어요. 연결을 확인해 주세요.")}
  };
  el("music").onclick=()=>{
    if(state.music)return;
    previousMetric=state.metric;change({music:true,metric:0});
  };
  el("report").onclick=()=>{if(state.music)change({music:false,metric:previousMetric})};
  el("place").onclick=()=>{
    pause();
    find({title:"영상에 담을 지점",view:{...state,day:"now"},current:state.id,done:id=>change({id})});
  };
  el("hour").onchange=e=>change({hour:+e.target.value});
  el("hour").onfocus=pause;
  el("cold").onclick=()=>change({hour:story.lows[0]});
  el("feel").onclick=()=>change({metric:1});
  el("temp").onclick=()=>change({metric:0});
  paint.forEach((b,train)=>b.onclick=()=>change({train},true));
  scenes.forEach((button,i)=>button.onclick=()=>{
    player.at(i*second);
    const bounds=el("screen").getBoundingClientRect();
    if(bounds.top<0||bounds.bottom>innerHeight)el("screen").scrollIntoView({block:"center",behavior:"instant"});
  });
  el("save").onclick=()=>{pause();exporter.show(story.music?{...story,hour:showing}:story,player.sound())};
  el("link").onclick=()=>document.getElementById("share").click();
  function open(fragment){
    active=true;book?.close();player.standard(false);exporter.close();el("data").open=false;
    const next=read(fragment,stations,atMap());
    state=null;previousMetric=1;change(next);
  }
  function close(){
    active=false;book?.close();pause();player.standard(false);exporter.close();
    render?.dispose();render=null;player.set(null);
    root.dataset.ready="closed";
  }
  const at=()=>({id:state.id,hour:showing,metric:state.metric,day:"now"});
  return {open,close,pause,hash,text,at};
}
