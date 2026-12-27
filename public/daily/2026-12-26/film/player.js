import {chapters,indexAt,length} from "./book.js";
import {el,icon,stamp,still} from "./frame.js";

const files={tall:"art/film-tall.mp4",wide:"art/film-wide.mp4"};
const weight={tall:"11.6",wide:"12.9"};
const bound=t=>Number.isFinite(t)?Math.max(0,Math.min(length,t)):0;
const compact=()=>matchMedia("(orientation:portrait) and (max-width:820px)").matches;
function control(key,state,label){
  const btn=el(key);
  if(btn.dataset.glyph!==state){
    btn.dataset.glyph=state;btn.innerHTML=icon(state);
  }
  btn.title=label;btn.setAttribute("aria-label",label);
}

function bigScreen(active){
  const shell=el("cinema");
  let fallback=false;
  function paint(){
    const current=fallback||document.fullscreenElement===shell;
    shell.classList.toggle("cf-wide-open",current);
    document.body.classList.toggle("cf-modal",fallback);
    control("full",current?"shrink":"enlarge",current?"전체 화면 닫기":"전체 화면");
  }
  const isFull=()=>fallback||document.fullscreenElement===shell;
  const close=()=>{
    if(document.fullscreenElement===shell)document.exitFullscreen().catch(()=>{});
    fallback=false;paint();
  };
  async function toggle(){
    if(isFull())return close();
    if(!active())return;
    if(shell.requestFullscreen&&document.fullscreenEnabled){
      try{await shell.requestFullscreen({navigationUI:"hide"});if(!active())close();return}
      catch{/* Embedded browsers can disallow the Fullscreen API. */}
    }
    if(!active())return;
    fallback=true;paint();el("play").focus({preventScroll:true});
  }
  document.addEventListener("fullscreenchange",paint);
  el("full").onclick=toggle;
  document.addEventListener("keydown",e=>{
    if(!fallback||shell.querySelector("dialog[open]"))return;
    if(e.key==="Escape"){e.preventDefault();close();el("full").focus();return}
    if(e.key!=="Tab")return;
    const list=[...shell.querySelectorAll("button:not(:disabled):not([tabindex='-1']),input")].filter(n=>n.getClientRects().length);
    const i=list.indexOf(document.activeElement);
    if(i<0||i===0&&e.shiftKey||i===list.length-1&&!e.shiftKey){
      e.preventDefault();list[e.shiftKey?list.length-1:0]?.focus();
    }
  });
  return {toggle,isFull,close};
}

// Attach a movie only on a play gesture. Rotation alone never fetches the
// second file. Offer the other cut on pause, retaining the exact timeline.
export function player({changed,question,finish,read,mounted}){
  const screen=el("cinema"),video=el("video"),slider=el("seek");
  const cover=el("cover"),front=el("front"),hit=el("screen");
  const cap=el("noises"),track=video.querySelector("track");
  const big=bigScreen(mounted);
  let place=0,index=-1,shape="",wants=false,failed=false;
  let target=null,attached=false,prepared=false,waiting=false;
  let generation=0,waitingID=0,clock=0,subtitles=false,muted=true;
  let mode="",last=-1;

  function adapt(){
    if(attached)return;
    const next=compact()?"tall":"wide";
    if(next===shape)return;
    shape=next;
    screen.dataset.shape=shape;
    if(index>=0)poster();
  }
  function offerSwitch(){
    const button=el("switch"),next=compact()?"tall":"wide";
    button.hidden=!attached||!prepared||failed||wants||place>=length||next===shape;
    if(!button.hidden)button.textContent=(next==="tall"?"세로판":"가로판")+"으로 이어 보기 · "+weight[next]+"MB";
  }
  function poster(){
    const chapter=chapters[index];
    const path=still(chapter,shape==="tall");
    if(cover.getAttribute("src")!==path){cover.removeAttribute("data-unavailable");cover.src=path;screen.style.setProperty("--still","url("+new URL(path,document.baseURI).href+")")}
    cover.hidden=false;
  }
  function spoken(){
    if(!subtitles)return;
    const cues=track.track?.activeCues;
    cap.textContent=cues?.length?"♪  "+cues[0].text:track.readyState===3?
      "자막을 열지 못했어요. 전체 해설에서 읽어 보세요.":attached?"음악과 효과음":"재생하면 소리 자막이 나옵니다.";
  }
  function captions(){
    track.track.mode=subtitles?"hidden":"disabled";
    cap.hidden=!subtitles;el("cc").setAttribute("aria-pressed",String(subtitles));
    spoken();
  }
  function sound(){
    video.muted=muted;
    control("sound",muted?"mute":"wave",muted?"소리 켜기":"소리 끄기");
  }
  function clockFace(value){
    const t=bound(value);
    place=t;
    const at=indexAt(place);
    const next=Math.floor(t*10)/10;
    if(last!==next){
      el("line").style.setProperty("--cf-played",next/length*100+"%");
      slider.value=next;
      if(Math.floor(last)!==Math.floor(next)){
        el("time").textContent=stamp(next);
        slider.setAttribute("aria-valuetext",stamp(next)+" / 1:12 · "+chapters[at].title);
      }
      last=next;
    }
    if(index!==at){index=at;changed(at);poster();mode=""}
    if(!mode||next===length)paint();
  }
  function paint(){
    if(index<0)return;
    const chapter=chapters[index];
    const end=place>=length;
    const next=failed?"fault":wants?(waiting||!prepared?"wait":"play"):end?"end":"pause";
    const version=[next,index,shape,attached,prepared,place>chapter.start].join("/");
    if(mode===version)return;
    mode=version;offerSwitch();screen.dataset.state=next;screen.dataset.prepared=String(prepared);
    cover.hidden=prepared&&target===null;
    el("error").hidden=!failed;
    hit.hidden=failed;
    el("launch").innerHTML=icon(next==="wait"?"waiting":end?"reset":"play");
    const verb=end?"다시 재생":place>chapter.start?"이어 보기":"재생";
    const label=wants?"일시 정지":failed?"다시 시도":verb;
    control("play",wants?"pause":end?"reset":"play",label);
    el("verb").textContent=label;
    front.querySelector("b").textContent=next==="wait"?"영상 준비 중":end?"처음부터 다시 보기":chapter.title;
    front.querySelector("small").textContent=next==="wait"?"화면을 누르면 멈춰요":end?"여섯 장면을 모두 지났어요":
      (shape==="tall"?"세로":"가로")+" · "+weight[shape]+"MB  ·  "+(muted?"무음":"소리 켜짐");
    el("prev").disabled=index===0;
    el("next").disabled=index===chapters.length-1;
  }

  function pending(on){
    waiting=on;clearTimeout(waitingID);
    if(on&&wants)waitingID=setTimeout(()=>{if(attached&&waiting&&wants)fault()},18000);
    paint();
  }
  function pause(){
    wants=false;generation++;
    cancelAnimationFrame(clock);clock=0;
    if(!video.paused)video.pause();
    pending(false);
  }
  function release(){
    pause();
    attached=false;target=null;prepared=false;failed=false;screen.dataset.activated="false";
    if(video.hasAttribute("src")){video.removeAttribute("src");video.load()}
    mode="";paint();spoken();
  }
  function fault(){
    if(!mounted()||!attached)return;
    release();failed=true;paint();
    el("speech").textContent="영상이 열리지 않았어요. 다시 시도하거나 그림으로 볼 수 있습니다.";
  }
  function sync(){
    if(!mounted()||!attached||target!==null||video.seeking||!prepared)return;
    const t=bound(video.currentTime);
    clockFace(t);
    if(wants&&question(t))pause();
  }
  function tick(){
    clock=0;
    if(!mounted()||!wants)return;
    sync();
    if(wants)clock=requestAnimationFrame(tick);
  }
  function land(){
    if(!attached||!mounted()||video.readyState<1||target===null)return;
    const aim=target;
    target=null;
    try{
      if(Math.abs(video.currentTime-aim)>.015){
        video.currentTime=aim;
        if(wants)pending(true);
      }
    }catch{fault()}
    paint();
  }
  function scroll(){
    if(big.isFull())return;
    const r=screen.getBoundingClientRect();
    if(r.top<0||r.bottom>window.innerHeight){
      screen.scrollIntoView({block:r.height<window.innerHeight?"center":"start",behavior:"instant"});
    }
  }
  function play(bring=true){
    if(!mounted()||wants)return;
    if(place>=length)jump(0);
    screen.dataset.activated="true";
    if(bring)scroll();
    if(!attached){
      adapt();
      failed=false;prepared=false;attached=true;target=place;
      video.preload="auto";video.src=files[shape];video.load();
      sound();captions();
    }
    wants=true;pending(true);
    const id=++generation;
    const rejected=err=>{
      if(id!==generation||!wants||!mounted())return;
      if(err?.name==="NotAllowedError"){
        pause();muted=true;sound();
        el("speech").textContent="무음으로 바꿨어요. 재생 버튼을 다시 눌러 주세요.";
        return;
      }
      fault();
    };
    try{video.play()?.catch(rejected)}catch(error){rejected(error)}
  }
  function jump(to){
    const at=bound(to);
    if(at===length)pause();
    if(attached){
      target=at;
      land();
    }else failed=false;
    clockFace(at);paint();spoken();
  }
  function select(i,bring=false){
    if(!Number.isInteger(i)||!chapters[i])return;
    jump(chapters[i].start);
    if(bring)scroll();
  }
  function toggle(){
    if(wants)pause();else play();
  }
  function prompt(){
    mode="";paint();
  }
  function expand(){
    big.toggle();
  }
  function onKey(e){
    if(!mounted()||e.ctrlKey||e.metaKey||e.altKey||document.querySelector("dialog[open]"))return;
    const onRail=e.target===slider,k=e.key.toLowerCase();
    if(e.target.matches?.("input:not([type=range]),textarea,[contenteditable]"))return;
    if(!screen.contains(document.activeElement)&&!big.isFull())return;
    if(k==="k")toggle();
    else if(k==="m")el("sound").click();
    else if(k==="f")expand();
    else if(!onRail&&k==="arrowleft")jump(place-5);
    else if(!onRail&&k==="arrowright")jump(place+5);
    else if(onRail&&k===" ")toggle();
    else return;
    e.preventDefault();
  }
  window.addEventListener("resize",()=>{
    if(!mounted())return;
    if(!attached){adapt();paint()}
    offerSwitch();
  });
  window.addEventListener("keydown",onKey);
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&mounted())pause()});
  window.addEventListener("pagehide",()=>{if(mounted())pause()});
  video.onloadedmetadata=()=>{
    if(attached){captions();land()}
  };
  video.onloadeddata=()=>{
    if(!attached)return;
    prepared=true;
    if(!video.seeking)pending(false);
    spoken();paint();
  };
  video.onwaiting=()=>{if(wants)pending(true)};
  video.onseeked=()=>{
    if(!attached)return;
    if(video.readyState>=2)prepared=true;
    if(!video.seeking)pending(false);
    sync();paint();spoken();
  };
  video.onplaying=()=>{
    if(!attached||!mounted()||!wants){video.pause();return}
    prepared=true;pending(false);spoken();land();
    if(!clock)clock=requestAnimationFrame(tick);
  };
  video.ontimeupdate=sync;
  video.onpause=()=>{if(wants&&!video.ended&&video.paused&&attached&&!waiting)pause()};
  video.onended=()=>{
    if(!mounted()||!attached||!video.ended)return;
    pause();clockFace(length);finish();
  };
  video.onerror=()=>{if(video.error&&attached)fault()};
  track.track.oncuechange=spoken;track.onerror=spoken;
  el("prev").onclick=()=>select(index-1);
  el("next").onclick=()=>select(index+1);
  el("play").onclick=hit.onclick=el("retry").onclick=()=>toggle();
  el("silent").onclick=()=>{big.close();read()};
  el("switch").onclick=()=>{
    if(el("switch").hidden||!attached||wants)return;
    const at=bound(video.currentTime);
    release();adapt();jump(at);play();
    el("play").focus({preventScroll:true});
  };
  el("sound").onclick=()=>{muted=!muted;sound();prompt()};
  el("cc").onclick=()=>{subtitles=!subtitles;captions()};
  slider.oninput=()=>jump(+slider.value);
  slider.addEventListener("keydown",e=>{
    if(!["ArrowRight","ArrowLeft"].includes(e.key))return;
    e.preventDefault();jump(Math.round(place)+(e.key==="ArrowRight"?1:-1));
  });
  function show(at){
    if(!attached)adapt();
    sound();captions();
    jump(at);
  }
  function close(){
    big.close();release();
  }
  return {show,pause,close,play,select,jump,at:()=>place,playing:()=>wants,fullscreen:big.isFull,exit:big.close};
}
