import {duration,where} from "./story.js";
import {limit} from "../paint.js";
import {el,press} from "./panel.js";
import {songURL} from "./encode.js";

const two=n=>String(n).padStart(2,"0");
export function preview(tease,cue){
  const canvas=el("canvas"),seek=el("seek"),play=el("play"),sound=el("sound");
  const buttons=[...el("cuts").querySelectorAll("button")];
  const audio=new Audio();audio.preload="none";
  let score=songURL,frame,playhead=0,raf=0,start=0,last=-1,ticket=0,singing=true,running=false;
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
    running=false;raf=0;audio.pause();controls();
  }
  function at(t){
    pause();render(t,true);controls();
  }
  function tick(){
    if(!running)return;
    const now=performance.now();
    const t=(now-start)/1000;
    if(t>=duration){at(duration);return}
    if(singing&&audio.readyState>=2&&!audio.paused&&!audio.seeking){
      // Keep the first tap responsive even when the sound arrives late.
      // After that, adjust gently toward the audio clock without going back.
      const gap=t-audio.currentTime;
      if(Math.abs(gap)>.18)audio.currentTime=t;
      else start+=limit(gap*100,-2,2);
    }
    render(Math.max(t,playhead));raf=requestAnimationFrame(tick);
  }
  function sync(){
    if(!running||!singing){audio.pause();return}
    const mark=++ticket;
    if(audio.src!==score)audio.src=score;
    audio.currentTime=playhead;
    audio.play().then(()=>{
      if(mark===ticket&&running&&Math.abs(audio.currentTime-playhead)>.09)audio.currentTime=playhead;
    }).catch(()=>{
      if(mark!==ticket||!running)return;
      singing=false;controls();tease("음악을 불러오지 못해 소리 없이 재생합니다.");
    });
  }
  function toggle(){
    if(running){pause();return}
    if(!frame&&score===songURL)return;
    if(playhead>=duration)render(0,true);
    running=true;start=performance.now()-playhead*1000;
    sync();controls();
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
    pause,at,standard,position:()=>playhead,sound:()=>singing,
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
