import {duration,where} from "./story.js";
import {limit} from "../paint.js";
import {el,press} from "./panel.js";
import {songURL} from "./encode.js";

const two=n=>String(n).padStart(2,"0");
export function preview(tease,cue,finished){
  const canvas=el("canvas"),seek=el("seek"),play=el("play"),sound=el("sound");
  const buttons=[...el("cuts").querySelectorAll("button")];
  const audio=new Audio();audio.preload="none";
  let score=songURL,frame,playhead=0,raf=0,start=0,last=-1,ticket=0,singing=true,running=false;
  let starting=false,advanced=0;
  const buffer=document.createElement("p");buffer.id="cs-buffer";buffer.hidden=true;
  buffer.setAttribute("role","status");buffer.textContent="음악을 준비하고 있어요.";
  el("canvas-wrap").append(buffer);
  function waitForSound(show){
    if(!show){buffer.hidden=true;return}
    if(!buffer.hidden)return;
    const host=el("book")?.open?el("book").querySelector(".cs-binding"):el("canvas-wrap");
    host.append(buffer);buffer.hidden=false;
  }
  function render(t,force=false){
    playhead=limit(t,0,duration);
    const index=where(playhead);
    const f=Math.floor(playhead*24+.0001);
    if(last===f&&!force)return;
    last=f;
    frame?.(canvas,playhead);
    if(seek.valueAsNumber!==playhead)seek.value=playhead.toFixed(1);
    seek.style.setProperty("--amount",playhead*100/duration+"%");
    const clock=Math.floor(playhead);
    seek.setAttribute("aria-valuetext",clock+"초 / 16초");
    el("time").textContent=two(clock)+" / 16";
    for(const [j,b] of buttons.entries()){
      if(j===index)b.setAttribute("aria-current","step");else b.removeAttribute("aria-current");
    }
    cue?.(playhead,running,singing);
    if(t>=duration)controls();
  }
  function controls(){
    const state=running?"on":playhead>=duration?"ended":"off";
    const label=running?"일시정지":state==="ended"?"처음부터 재생":"재생";
    play.dataset.state=state;el("screen").dataset.state=state;
    play.setAttribute("aria-label",label);play.title=label;
    el("toggle").setAttribute("aria-label","영상 "+label);
    cue?.(playhead,running,singing);
    press(sound,singing);sound.title=singing?"배경 음악 끄기":"배경 음악 켜기";
  }
  function pause(){
    ++ticket;
    if(raf)cancelAnimationFrame(raf);
    running=false;starting=false;raf=0;waitForSound(false);audio.pause();controls();
  }
  function at(t){
    pause();render(t,true);controls();
  }
  // While audible, the audio is the clock. A slow first packet or a rebuffer
  // must not seek past the first note or the hour the listener requested.
  function silent(){
    ++ticket;singing=false;starting=false;
    start=performance.now()-playhead*1000;
    audio.pause();waitForSound(false);controls();
    tease("음악을 불러오지 못해 소리 없이 재생합니다.");
  }
  // Only reaching the end during playback advances the queue. Scrubbing,
  // closing the tab and changing stations must never play the next file.
  function finish(){
    at(duration);
    finished?.(singing);
  }
  function tick(){
    if(!running)return;
    const now=performance.now();
    let t=playhead;
    if(singing){
      if(!starting&&audio.ended){finish();return}
      if(!starting&&!audio.seeking&&audio.readyState>=2&&audio.currentTime>playhead){
        t=audio.currentTime;advanced=now;
        if(!buffer.hidden)waitForSound(false);
      }else if(now-advanced>9000)silent();
      else if(now-advanced>270)waitForSound(true);
    }else t=Math.max(playhead,(now-start)/1000);
    if(t>=duration){finish();return}
    render(t);raf=requestAnimationFrame(tick);
  }
  function sync(){
    waitForSound(false);
    advanced=performance.now();start=advanced-playhead*1000;
    if(!running||!singing){starting=false;audio.pause();return}
    const mark=++ticket,target=playhead;
    starting=true;
    try{
      if(audio.src!==score)audio.src=score;
      audio.currentTime=target;
      audio.play().then(()=>{
        if(mark!==ticket||!running)return;
        // Some players discard seeks made before the metadata loaded.
        if(audio.currentTime<target-.06)audio.currentTime=target;
        starting=false;
      }).catch(()=>{if(mark===ticket&&running)silent()});
    }catch{if(mark===ticket&&running)silent()}
  }
  function toggle(){
    if(running){pause();return}
    if(!frame&&score===songURL)return;
    if(playhead>=duration)render(0,true);
    running=true;sync();controls();
    raf=requestAnimationFrame(tick);
  }
  seek.onpointerdown=pause;
  seek.oninput=()=>at(+seek.value);
  seek.onkeydown=e=>{
    const back=["ArrowLeft","ArrowDown"].includes(e.key),next=["ArrowRight","ArrowUp"].includes(e.key);
    if(back||next){e.preventDefault();at(playhead+(back?-1:1)*(e.shiftKey?4:.5))}
    if(e.key===" "){e.preventDefault();toggle()}
  };
  sound.onclick=()=>{++ticket;singing=!singing;sync();controls()};
  const large=el("large"),screen=el("screen");
  function standard(focus=true){
    if(large.open)large.close();
    if(screen.parentNode!==large)return;
    el("slot").append(screen);
    el("expand").hidden=false;el("shrink").hidden=true;
    if(focus)el("expand").focus({preventScroll:true});
  }
  function expand(){
    large.append(screen);
    el("expand").hidden=true;el("shrink").hidden=false;
    large.showModal();play.focus({preventScroll:true});
  }
  large.addEventListener("cancel",e=>{e.preventDefault();standard()});
  large.addEventListener("close",()=>{if(!large.open)standard(false)});
  el("expand").onclick=expand;
  el("shrink").onclick=()=>standard();
  play.onclick=toggle;el("toggle").onclick=()=>{
    if(!running&&!large.open){
      const b=screen.getBoundingClientRect();
      if(b.top<0||b.bottom>innerHeight)screen.scrollIntoView({block:"center",behavior:"instant"});
    }
    toggle();
  };
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&running)pause()});
  controls();
  return {
    from(t){at(t);toggle()},
    listen(t){singing=true;at(t);toggle()},
    pause,at,standard,playing:()=>running,position:()=>playhead,sound:()=>singing,
    set(frameFn,t=0,song=songURL){
      if(score!==song){
        pause();score=song;
        if(audio.src){audio.removeAttribute("src");audio.load()}
      }
      frame=frameFn;
      const ok=!!frame;
      el("lost").hidden=ok;canvas.hidden=!ok;
      for(const btn of [el("toggle"),el("save"),el("expand"),play,sound,seek])btn.disabled=!ok;
      at(t);
    }
  };
}
