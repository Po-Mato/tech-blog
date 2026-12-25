import {makeBoard} from "./board.js";
import {getBest,remember,rank,begin,CANONICAL,TARGET,title} from "./model.js";
import {kitchen} from "./sound.js";

const $=id=>document.getElementById(id);
const board=$("board"),screen=()=>document.body.dataset.screen;
const sound=kitchen($("sound"));
let storage;
try{storage=window.localStorage}catch{/* memory only */}
let best=getBest(storage),baseline=best,last,clearHit;
const game=makeBoard(board,$("hud"),land,finish,sound);
const format=n=>n.toLocaleString("ko-KR")+"층";
function record(){best=Math.max(best,getBest(storage));$("record").textContent=format(best)}
window.addEventListener("storage",record);record();

function switchTo(next){
  const menu=next==="menu";
  document.body.dataset.screen=next;
  for(const id of ["menu","footer","help"])$(id).hidden=!menu;
  $("play").hidden=menu;
  $("pause").hidden=next!=="play";
  document.querySelector(".home").hidden=!menu;
  document.querySelector(".views").hidden=!menu;
}
function focusBoard(){board.focus({preventScroll:true})}
function home(){
  game.stop();
  for(const d of document.querySelectorAll("dialog[open]"))d.close();
  switchTo("menu");record();
  $("start").focus({preventScroll:true});
}
function hud(state){
  $("floors").textContent=state.count;
  $("goal").textContent=state.count>=TARGET?"기록 도전":"목표 25층";
  const n=state.combo%3;
  $("streak").setAttribute("aria-label","보너스 딸기 "+n+"개");
  Array.from($("streak").children).forEach((el,i)=>el.classList.toggle("full",n>i));
  $("hint").classList.toggle("short",state.count>1);
  $("hint").querySelector("span").textContent=state.count>1?"눌러서 쌓기":matchMedia("(pointer:coarse)").matches?"겹칠 때 화면을 톡!":"화면 클릭 또는 스페이스바로 놓기";
}
function start(keep=false){
  sound.unlock();sound.play("start");
  if($("finish").open)$("finish").close();
  clearTimeout(clearHit);$("hit").className="hit";
  if(!keep){baseline=best;last=null}
  switchTo("play");window.scrollTo(0,0);
  hud(keep?last:begin());game.start(keep);focusBoard();
}
function land(state,event,y){
  hud(state);
  best=remember(storage,best,state.count);
  const hit=$("hit");
  hit.textContent=event.goal?"25층 완성!":event.boost?"크림 보너스!":event.exact?
    (state.combo>1?state.combo+"연속 딱!":"딱 맞았어요!"):(state.count%5===0?format(state.count)+" 돌파!":"");
  $("announce").textContent=format(state.count)+" "+hit.textContent;
  clearTimeout(clearHit);
  hit.style.top=y+"px";
  hit.className="hit";
  if(hit.textContent){
    hit.getBoundingClientRect();
    hit.className=event.boost||event.goal?"hit pop bonus":"hit pop";
    clearHit=setTimeout(()=>hit.className="hit",780);
  }
}
function finish(state,goal){
  last=state;switchTo("finish");
  record();
  $("finish-title").textContent=goal?"25층 완성!":state.count>baseline?"새 기록 달성!":rank(state.count);
  $("total").textContent=format(state.count);
  $("detail").textContent="딱 맞춘 층 "+state.perfect+"개 · 최장 연속 "+state.bestCombo+"번";
  $("best").textContent="최고 기록 "+format(best);
  $("again").hidden=goal;$("more").hidden=!goal;
  $("manual").hidden=true;$("share-status").textContent="";
  $("finish").showModal();
}
function pause(){
  if(screen()!=="play"||!game.pause())return;
  switchTo("pause");
  $("paused-at").textContent="지금까지 "+format(game.score)+"을 쌓았어요.";
  $("rest").showModal();
}
function resume(){
  if(screen()!=="pause")return;
  $("rest").close();switchTo("play");game.resume();focusBoard();
}
$("start").addEventListener("click",()=>start());
$("again").addEventListener("click",()=>start());
$("more").addEventListener("click",()=>start(true));
$("return").addEventListener("click",home);
$("leave").addEventListener("click",home);
$("pause").addEventListener("click",pause);
$("resume").addEventListener("click",resume);
document.addEventListener("visibilitychange",()=>{if(document.hidden)pause()});
window.addEventListener("pagehide",pause);
window.addEventListener("blur",pause);
$("rest").addEventListener("cancel",e=>{e.preventDefault();resume()});
$("finish").addEventListener("cancel",e=>{e.preventDefault();home()});
$("story-button").addEventListener("click",()=>$("story").showModal());
for(const id of ["guide","help"])$(id).addEventListener("click",()=>$("rules").showModal());
$("understood").addEventListener("click",()=>$("rules").close());
for(const dialog of document.querySelectorAll("dialog")){
  if(!dialog.querySelector(".close"))continue;
  dialog.querySelector(".close").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("click",e=>{
    if(e.target!==dialog)return;
    const b=dialog.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
  });
}
board.addEventListener("pointerdown",e=>{
  if(e.isPrimary&&e.button===0){e.preventDefault();focusBoard();game.drop()}
});
board.addEventListener("click",e=>{if(e.detail===0)game.drop()});
window.addEventListener("keydown",e=>{
  if(e.metaKey||e.altKey||e.ctrlKey)return;
  if(e.code==="KeyP"&&screen()==="pause"&&!e.repeat){resume();return}
  if(screen()!=="play")return;
  if(e.key==="Escape"||e.code==="KeyP"){
    e.preventDefault();if(!e.repeat)pause();return;
  }
  if(e.key!==" "&&e.key!=="Enter")return;
  if(e.target.closest("button,a"))return;
  e.preventDefault();if(!e.repeat)game.drop();
});
$("start").disabled=false;

$("share").addEventListener("click",async()=>{
  const text="딸기 케이크 "+format(last.count)+" 완성! 내 기록에 도전해 보세요.";
  const payload={title,text,url:CANONICAL};
  $("manual").hidden=true;$("share-status").textContent="";
  if(navigator.share){
    try{await navigator.share(payload);return}
    catch(e){if(e.name==="AbortError")return}
  }
  const value=text+"\n"+CANONICAL;
  try{
    await navigator.clipboard.writeText(value);
    $("share-status").textContent="기록과 게임 주소를 복사했어요.";
  }catch{
    $("manual").hidden=false;
    const input=$("manual").querySelector("textarea");
    input.value=value;input.focus();input.select();input.setSelectionRange(0,value.length);
  }
});
let objectURL="";
$("save").addEventListener("click",async()=>{
  const result=last;$("save").disabled=true;
  try{
    const {receipt}=await import("./receipt.js");
    const blob=await receipt(result);
    if(!blob)throw Error();
    if(!result||result!==last||!$("finish").open)return;
    objectURL=URL.createObjectURL(blob);
    $("file").href=$("card").src=objectURL;
    $("file").download="딸기-케이크-"+result.count+"층.png";
    $("download").showModal();
  }catch{$("share-status").textContent="기록 이미지를 만들지 못했어요. 다시 시도해 주세요."}
  finally{$("save").disabled=false}
});
$("download").addEventListener("close",()=>{
  $("file").removeAttribute("href");$("card").removeAttribute("src");
  if(objectURL)URL.revokeObjectURL(objectURL);objectURL="";
  $("save").focus({preventScroll:true});
});
