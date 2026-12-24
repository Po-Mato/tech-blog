import {places,lines,letters,clean,limit,validated,encode,decode} from "./model.js";
import {attach} from "./globe.js";
import {music} from "./sound.js";

const $=id=>document.getElementById(id);
const form=$("write"),message=$("message"),from=$("from"),canvas=$("globe");
let notice,card=null,first=true,revision=0,custom="",previous=0;
function toast(text){
  clearTimeout(notice);$("toast").textContent=text;
  notice=setTimeout(()=>$("toast").textContent="",3000);
}
const chime=music($("sound"),toast);
const globe=attach({
  canvas,poster:$("poster"),onTouch:chime,
  onMode(interactive){
    if(!interactive)$("how").textContent="눌러서 눈을 내려요";
  }
});
function syncMotion(){
  const label=globe.moving?"눈 멈추기":"눈 내리기";
  $("motion").title=label;
  $("motion").setAttribute("aria-label",label);
  $("motion").querySelector("use").setAttribute("href",globe.moving?"#i-pause":"#i-play");
}
$("shake").addEventListener("click",()=>globe.shake());
$("motion").addEventListener("click",()=>{globe.freeze();syncMotion()});
canvas.addEventListener("stop-snow",syncMotion);
syncMotion();
const fonts=Promise.allSettled([
  document.fonts.load("800 40px LetterSerif","서울"),
  document.fonts.load("500 36px UI","서울"),
  document.fonts.load("55px Hand","Merry")
]);
function unavailable(){
  $("how").textContent="풍경을 다시 불러오세요";
  $("save").disabled=true;
  toast("풍경을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.");
}
canvas.addEventListener("no-preview",unavailable);
let loading=null;
async function landscape(id){
  const seq=++revision;
  const place=places.find(p=>p.id===id);
  $("finish").disabled=$("save").disabled=$("shake").disabled=$("motion").disabled=true;
  if(id!==places[0].id)$("poster").hidden=true;
  try{
    if(!loading)loading=globe.init(place);
    await loading;
    if(seq!==revision)return;
    if(canvas.dataset.place!==id||!globe.ready)await globe.select(place);
    if(seq!==revision)return;
    $("save").disabled=$("shake").disabled=$("motion").disabled=false;
  }catch{
    if(seq===revision){loading=null;unavailable()}
  }finally{if(seq===revision)$("finish").disabled=false}
}
function check(strict=false){
  const m=clean(message.value),f=clean(from.value);
  const count=letters(m).length;
  $("length").textContent=count+" / "+limit.message;
  $("length").classList.toggle("full",count>limit.message);
  let problem="",target=message;
  if(!m.replace(/[\s\u200b-\u200f\u2060\ufe0f]/g,"")&&strict)problem="카드에 담을 글을 적어 주세요.";
  else if(count>limit.message||m.length>500)problem="카드 문구를 80자 이내로 줄여 주세요.";
  else if(m.split("\n").length>limit.rows)problem="직접 줄을 바꿀 때는 네 줄까지 쓸 수 있어요.";
  else if(letters(f).length>limit.from||f.length>84){problem="보내는 사람은 12자까지 쓸 수 있어요.";target=from}
  $("error").textContent=problem;$("error").hidden=!problem;
  for(const el of [message,from])el.setAttribute("aria-invalid",String(!!problem&&target===el));
  if(problem&&strict)target.focus();
  return !problem;
}
form.addEventListener("change",e=>{if(e.target.name==="place"){landscape(e.target.value);chime()}});
form.addEventListener("input",e=>{if(!e.isComposing)check()});
form.addEventListener("compositionend",()=>check());
$("shuffle").addEventListener("click",()=>{
  const i=lines.indexOf(message.value);
  if(i<0&&message.value)custom=message.value;
  previous=(i>=0?i+1:previous+1)%(lines.length+(custom?1:0));
  message.value=lines[previous]??custom;
  message.scrollTop=0;check();chime();
  $("undo").hidden=!custom||message.value===custom;
});
$("undo").addEventListener("click",()=>{
  message.value=custom;$("undo").hidden=true;check();message.focus();
});
function display(next,received){
  card=next;
  document.body.classList.toggle("complete",!!card);
  $("finished").hidden=!card;$("manual").hidden=true;
  $("manual").querySelector("input").value="";
  if(card){
    $("words").textContent=card.message;
    $("author").hidden=!card.from;
    $("author").querySelector("bdi").textContent=card.from;
    $("edit").hidden=received;$("new").hidden=!received;
    $("share").hidden=typeof navigator.share!=="function";
  }else{
    $("words").textContent=$("author").querySelector("bdi").textContent="";
    check();
  }
  if(!first){
    if(card)$("card-title").focus({preventScroll:true});
    if(card||received)window.scrollTo(0,0);
  }
  document.documentElement.classList.remove("opening");
  first=false;
}
form.addEventListener("submit",e=>{
  e.preventDefault();
  if(!check(true))return;
  const next=validated({place:form.elements.place.value,message:message.value,from:from.value});
  if(!next){toast("문구와 이름을 확인해 주세요.");return}
  display(next,false);globe.center();chime();
});
$("edit").addEventListener("click",()=>{
  display(null,false);
  message.focus({preventScroll:true});
  if(message.getBoundingClientRect().bottom>window.innerHeight)message.scrollIntoView({block:"center"});
});
function openPage(){
  const next=decode(location.hash);
  document.querySelectorAll("dialog[open]").forEach(d=>d.close());
  if(!next&&location.hash.startsWith("#post="))toast("카드 링크가 온전하지 않아요. 전체 링크를 확인해 주세요.");
  if(next&&next.place!==places[0].id)$("poster").hidden=true;
  display(next,true);
  landscape(next?.place||form.elements.place.value);
}
window.addEventListener("hashchange",openPage);
openPage();

function address(){
  return new URL("./",location.href).href+encode(card);
}
function manual(){
  const input=$("manual").querySelector("input");
  $("manual").hidden=false;input.value=address();
  input.focus();input.select();input.setSelectionRange(0,input.value.length);
}
$("link").addEventListener("click",async()=>{
  try{
    await navigator.clipboard.writeText(address());
    $("manual").hidden=true;
    toast("카드 링크를 복사했어요. 메시지에 붙여 넣어 주세요.");
  }catch{if(card)manual()}
});
$("share").addEventListener("click",async()=>{
  try{await navigator.share({title:"서울에서 온 크리스마스 카드",url:address()})}
  catch(e){if(e.name!=="AbortError"&&card)manual()}
});
$("about").addEventListener("click",()=>$("story").showModal());
for(const dialog of document.querySelectorAll("dialog")){
  dialog.querySelector(".close").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("click",e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  });
}
let downloadURL;
$("download").addEventListener("close",()=>{
  $("saved").removeAttribute("src");$("download-link").removeAttribute("href");
  URL.revokeObjectURL(downloadURL);
});
$("save").addEventListener("click",async()=>{
  const selected=card,seq=revision;
  $("save").disabled=true;
  $("save").setAttribute("aria-busy","true");
  try{
    const [{renderCard}]=await Promise.all([import("./card.js"),fonts]);
    if(card!==selected||seq!==revision)return;
    const sheet=renderCard(card,globe.snapshot());
    const blob=await new Promise(resolve=>sheet.toBlob(resolve,"image/png"));
    if(card!==selected||seq!==revision)return;
    if(!blob)throw Error("PNG");
    downloadURL=URL.createObjectURL(blob);
    $("saved").src=$("download-link").href=downloadURL;
    $("download-link").download="서울-스노우볼-"+places.find(p=>p.id===card.place).name+".png";
    $("download").showModal();
  }catch{toast("이미지를 만들지 못했어요. 잠시 후 다시 시도해 주세요.")}
  finally{
    if(seq===revision)$("save").disabled=!globe.ready;
    $("save").removeAttribute("aria-busy");
  }
});
