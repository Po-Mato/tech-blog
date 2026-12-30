import {field, ink} from "./drawing.js";
import {Silence, PERIOD, timerText} from "./model.js";
import {initCard} from "./letter.js";
const $ = id=>document.getElementById(id);
const modal=$("silence"),pause=$("hold"),finish=$("finish"),motion=$("motion"),sound=$("sound");
const water=field($("lights")), sky=field($("sky"),"still");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
let moving=!reduced.matches,sceneVisible=true,last=-Infinity,animation=0,clock,touched=false;
let sea,noiseLevel,listening=false;

for (const canvas of document.querySelectorAll("[data-ink]")) {
  ink(canvas.getContext("2d"),canvas.dataset.ink,190,143,2.15);
}
function toggleLabel(node,state,on,off){
  node.setAttribute("aria-pressed",String(state));
  node.querySelector("span").textContent=state?on:off;
}
function render(t) {
  if (modal.open) {
    const left=clock.read(t);
    if(!left&&clock.playing)complete();
    const label=timerText(left);
    if($("seconds").textContent!==label)$("seconds").textContent=label;
    $("track").firstElementChild.style.transform="scaleX("+(left/PERIOD)+")";
    sky(moving&&clock.playing?t/1000:0,moving&&clock.playing?1-left/PERIOD:1);
  } else if(sceneVisible) water(moving?t/1000:0);
}
function frame(t) {
  animation=0;
  const run=modal.open?clock.playing:moving&&sceneVisible;
  if(document.hidden||!run)return;
  if(t-last>=(moving?1000/23:200)){
    render(t);last=t;
  }
  animation=requestAnimationFrame(frame);
}
function refresh(){
  cancelAnimationFrame(animation);last=-Infinity;
  toggleLabel(motion,moving,"움직임","멈춤");
  render(performance.now());
  if(!document.hidden)animation=requestAnimationFrame(frame);
}
function complete(){
  clock.end();
  $("quiet-title").textContent="함께 기억합니다";
  $("quiet-text").textContent="이곳에 조금 더 머무르셔도 좋습니다.";
  $("quiet-text").nextElementSibling.hidden=true;
  pause.textContent="다시 묵념하기";finish.textContent="돌아가기";
}
function begin(){
  if(!modal.open) modal.showModal();
  clock=new Silence(performance.now());
  $("quiet-title").textContent="잠시, 묵념합니다";
  $("quiet-text").textContent="179명의 희생자를 기립니다.";
  $("quiet-text").nextElementSibling.hidden=false;
  pause.textContent="잠시 멈춤";finish.textContent="묵념 마치기";
  listen(false);refresh();
}
function paused(){
  clock.pause(performance.now());
  if(!clock.remaining){complete();refresh();return}
  $("quiet-title").textContent="잠시 멈췄습니다";
  pause.textContent="계속하기";refresh();
}
// Four overlapping filtered noise swells. Sound is opt-in, never during silence.
function ocean(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  const context=new Audio();
  const bus=context.createGain();bus.gain.value=0;bus.connect(context.destination);
  const len=context.sampleRate*5;
  for(let i=0;i<4;i++){
    const loop=context.createBuffer(1,len,context.sampleRate),data=loop.getChannelData(0);
    let brown=0;
    for(let n=0;n<len;n++){
      const white=Math.random()*2-1;
      brown=(brown+white*.036)*.979;data[n]=(brown+white*.115)*Math.min(1,n/400,(len-n-1)/400);
    }
    const src=context.createBufferSource(), filter=context.createBiquadFilter(),gain=context.createGain();
    filter.type="lowpass"; filter.frequency.value=[430,1850,960,3050][i];filter.Q.value=-2;
    gain.gain.value=.32;
    const oscillator=context.createOscillator(),depth=context.createGain();depth.gain.value=.235;
    oscillator.frequency.value=[.071,.103,.146,.083][i];oscillator.connect(depth);depth.connect(gain.gain);
    src.buffer=loop;src.loop=true;src.playbackRate.value=1+i*.034;
    src.connect(filter).connect(gain).connect(bus);
    src.start(0,i);oscillator.start();
  }
  return [context,bus.gain];
}
let audioVersion=0;
async function listen(request){
  const version=++audioVersion;
  listening=request;
  toggleLabel(sound,listening,"켬","끔");
  try{
    if(listening&&!sea)[sea,noiseLevel]=ocean();
    if(!sea)return;
    if(listening)await sea.resume();
    if(audioVersion!==version)return;
    noiseLevel.cancelScheduledValues(sea.currentTime);
    if(listening)noiseLevel.setTargetAtTime(.49,sea.currentTime,.44);
    else{
      noiseLevel.setValueAtTime(0,sea.currentTime);
      await sea.suspend();
    }
  }catch{
    listening=false;
    sound.querySelector("span").textContent="지원 안 됨";
    sound.setAttribute("aria-pressed","false");sound.disabled=true;
  }
}
$("begin").addEventListener("click",begin);
$("quit").addEventListener("click",()=>modal.close());
modal.addEventListener("close",refresh);
pause.addEventListener("click",()=>{
  if(!clock.remaining)return begin();
  if(clock.playing)return paused();
  clock.resume(performance.now());
  $("quiet-title").textContent="잠시, 묵념합니다";pause.textContent="잠시 멈춤";refresh();
});
finish.addEventListener("click",()=>modal.close());
motion.addEventListener("click",()=>{touched=true;moving=!moving;refresh()});
sound.addEventListener("click",()=>listen(!listening));
reduced.addEventListener("change",()=>{if(!touched){moving=!reduced.matches;refresh()}});
document.addEventListener("visibilitychange",()=>{
  if(document.hidden) {
    if(listening)listen(false);
    if(modal.open&&clock.playing)paused();
  }
  refresh();
});
window.addEventListener("pagehide",()=>listen(false));
new IntersectionObserver(([entry])=>{sceneVisible=entry.isIntersecting;refresh()}).observe($("lights"));
window.addEventListener("resize",refresh);
refresh();
initCard();
