// Progressive enhancement. The native player, captions, printable guide,
// source links and MP4 downloads also work with scripts turned off.
const player=document.getElementById("player");
const clips=[...document.querySelectorAll("#index a")];
const compiled=clips.map(item=>({start:Number(item.dataset.time),title:item.querySelector("b").textContent,
  picture:item.querySelector("img").getAttribute("src")}));
const label=document.getElementById("at"),quiz=document.getElementById("interactive");
let scene=-1,wanted=null;

function show(at){
  const index=compiled.findLastIndex(ch=>ch.start<=at);
  if(index<0||index===scene)return;
  scene=index;
  const n=document.createElement("b");
  n.textContent=String(index+1).padStart(2,"0");
  label.replaceChildren(n," "+compiled[index].title);
  quiz.href="../#film/"+(index+1);
  clips.forEach((entry,i)=>{
    if(index===i)entry.setAttribute("aria-current","step");
    else entry.removeAttribute("aria-current");
  });
}
function seek(){
  if(wanted===null||player.readyState<1)return;
  const at=wanted;
  wanted=null;
  if(Math.abs(player.currentTime-at)>.025)player.currentTime=at;
}
function select(at,play){
  const chapter=compiled.find(ch=>ch.start===at);
  if(!chapter)return;
  wanted=at;show(at);
  if(player.getAttribute("poster")!==chapter.picture)player.poster=chapter.picture;
  seek();
  if(!play)return;
  if(player.error)player.load();
  player.scrollIntoView({block:"center",behavior:"instant"});
  player.focus({preventScroll:true});
  player.play().catch(e=>{
    if(e.name!=="AbortError")document.getElementById("problem").hidden=false;
  });
}
function start(){
  const raw=new URL(location.href).searchParams.get("t");
  const entry=compiled.find(ch=>String(ch.start)===raw);
  select(entry?.start||0,false);
}
player.addEventListener("loadedmetadata",seek);
player.addEventListener("play",seek);
player.addEventListener("timeupdate",()=>{
  if(wanted===null&&!player.seeking)show(player.currentTime);
});
player.addEventListener("playing",()=>{document.getElementById("problem").hidden=true});
player.addEventListener("error",()=>{document.getElementById("problem").hidden=false});
window.addEventListener("pagehide",()=>player.pause());
document.addEventListener("visibilitychange",()=>{if(document.hidden)player.pause()});
for(const item of document.querySelectorAll("a[data-time]")){
  item.addEventListener("click",event=>{
    if(event.metaKey||event.altKey||event.ctrlKey||event.shiftKey||event.button)return;
    event.preventDefault();
    const n=Number(item.dataset.time);
    select(n,true);
    try{history.replaceState(null,"",item.href)}catch{/* Playback works with history disabled. */}
  });
}
const print=document.getElementById("print");
print.hidden=false;
print.onclick=()=>{player.pause();window.print()};
window.addEventListener("beforeprint",()=>player.pause());
start();
