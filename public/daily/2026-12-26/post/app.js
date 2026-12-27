import {CANONICAL} from "../model.js";
import {chime} from "../hearth/chime.js";
import {address,assemble,decode} from "./routes.js";
import {session} from "./session.js";
import {theater,prefers} from "./stage.js";
import {controls} from "./controls.js";
import {sheets} from "./sheets.js";
import {buildPanel,update,action,playing} from "./panel.js";
import {finish} from "./finish.js";
import {$,text,hide} from "./labels.js";

export function post({stations,find,remember,tease}){
  buildPanel();
  const bells=chime();
  const app=$("app"),reduce=prefers();
  const covers=document.querySelectorAll(".mast,#skip-content,#main>footer");
  let pictures=new WeakMap();
  let sound=false,framed=false,live=false,match=null,generation=0,oldScroll=0;
  const view=()=>match.stats(),hash=()=>match?.hash()||address(1);
  const active=()=>live&&view().free;
  const notify=()=>{
    const flags=scene.stats();
    playing({...flags,sound,framed});
    app.dataset.running=String(flags.running);
    app.dataset.zoom=String(flags.zoomed);
    app.dataset.follow=String(flags.follow);
    app.dataset.ready=String(flags.ready);
    $("zoom").disabled=!flags.ready;
    $("play").disabled=!flags.ready;
    $("follow").disabled=!flags.ready;
  };
  function signal(type){
    if(!live||!sound)return;
    const event={open:"choose",ring:"use",touch:"move",drop:"choose",win:"end",full:"use",flip:"undo"}[type]||type;
    const info=event==="move"?{main:0,second:1,boost:view().drop.stamp}:type==="drop"?0:2;
    if(!bells.sound(event,info)){sound=false;notify();tease("이 기기에서는 소리를 켤 수 없어요.")}
  }
  const scene=theater({signal,notify,arrive:()=>{
    if(!live||!match.arrive())return;
    if(reduce.matches)signal("touch");
    draw("next");
  }});
  function pause(){
    if(!live)return;
    stop();scene.pause();
  }
  function reveal(el){
    if(!el?.isConnected)return;
    const r=el.getBoundingClientRect(),bounds=app.getBoundingClientRect();
    const visible=framed?Math.min(innerHeight,bounds.bottom):innerHeight;
    if(r.bottom>visible-6||r.top<(framed?bounds.top:0)){
      el.scrollIntoView({block:"nearest",behavior:"instant"});
    }
  }
  function front(id,expose=false){
    const node=$(id);
    node?.focus({preventScroll:true});
    if(expose)reveal(node);
  }
  function frame(wide){
    if(framed===wide)return;
    framed=wide;
    for(const el of covers)el.inert=wide;
    if(wide)oldScroll=scrollY;
    document.body.classList.toggle("pc-wide",wide);
    app.classList.toggle("pc-framed",wide);
    if(!wide){
      window.scrollTo({top:oldScroll,behavior:"instant"});
      if(live&&$("sport").hidden)front($("pass").hidden?"conclusion":"receive",true);
    }else app.scrollTop=0;
    notify();
  }
  function getReady(){
    if(framed)app.scrollTop=0;
    else if(app.getBoundingClientRect().top<0)app.scrollIntoView({block:"start",behavior:"instant"});
  }
  function clear(){
    hide("warning",true);text("warning","");
  }
  function replace(course,kind,shared){
    stop();clear();
    pictures=new WeakMap();
    match=session(course,shared);
    if(kind&&kind!=="duel")match.reset(kind);
    draw("where");getReady();
  }
  const sheet=sheets({stations,find,view,replace,pause,hash});
  const apply=accept=>{
    if(!accept||!active())return false;
    const s=view();action(s);scene.alter(s);
    return true;
  };
  function release(){
    if(!active()||!match.release())return;
    signal("drop");
    draw("pause");
    if(framed)app.scrollTop=0;
    else if($("field").getBoundingClientRect().top<-4)$("sport").scrollIntoView({behavior:"instant",block:"start"});
  }
  const stop=controls({ready:active,aim:()=>view().aim,lens:scene.lens,
    point:(x,z)=>apply(match.place(x,z)),move:(x,z)=>apply(match.move(x,z)),release,
    exitWide:()=>{if(live&&framed)frame(false)}});
  function onward(){
    const review=view().phase==="review";
    if(!(review?match.back():match.proceed()))return;
    const s=view();
    if(s.phase==="end"&&!review)signal("win");
    draw(s.phase==="end"?"conclusion":s.phase==="pass"?"receive":"pad");
    getReady();
  }
  function watch(i,n){
    if(!match.inspect(i,n))return;
    draw("play",true);getReady();
  }
  function pick(i){
    if(!match.choose(i))return;
    draw("card-"+i);
  }
  async function invite(){
    const target=hash(),version=generation;
    try{
      await navigator.clipboard.writeText(CANONICAL+target);
      if(live&&generation===version)tease("대결 링크를 복사했어요. 조작 기록이 함께 들어가요.");
    }catch{if(live&&generation===version)sheet.manual(target)}
  }
  async function download(button,capture){
    if(button.disabled)return;
    button.disabled=true;const version=generation;
    const snapshot=view(),url=hash();
    try{
      const {send}=await import("./card.js");
      if(!live||generation!==version)return;
      await send(snapshot,capture,url);
    }catch{
      if(live&&generation===version)tease("도전장을 만들지 못했어요. 대결 링크를 써 주세요.");
    }finally{button.disabled=false}
  }
  const resultActions={pick,watch,again:sheet.again,share:invite,qr:()=>sheet.manual(hash()),download,
    next:tag=>tag?sheet.standard(assemble(stations,tag)):sheet.list()};
  function draw(focus,replay=false){
    generation++;stop();scene.pause();
    const s=view();
    update(s);
    if(s.phase==="end"){
      finish(s,target=>{
        const book=target.books[target.card];
        if(pictures.has(book))return pictures.get(book);
        const card=scene.shot(target);
        if(card)pictures.set(book,card);
        return card;
      },resultActions);
    }else{
      $("results").replaceChildren();
      if(s.phase!=="pass")scene.update(s,replay);
      else{
        $("spoken").textContent="B 차례입니다.";
        $("location").textContent="";
        $("wrap-score").replaceChildren();
      }
    }
    remember();
    if(focus)front(focus,focus==="next"||focus==="receive");
  }
  function toggle(id){
    if(!scene.toggle(id))return;
    if(id==="follow")tease(scene.stats().follow?"낙하할 때 카메라가 소포를 따라가요.":"눈밭에서 두 경로를 함께 봐요.");
  }
  for(const btn of app.querySelectorAll("[data-canopy]")){
    const id=+btn.dataset.canopy;
    btn.onclick=()=>{if(active()&&apply(match.mode(id)))signal("open")};
  }
  $("recall").onclick=()=>{if(active()&&apply(match.recall()))signal("flip")};
  $("release").onclick=release;
  $("pause").onclick=scene.togglePlay;
  $("play").onclick=scene.togglePlay;
  $("frame").oninput=e=>scene.seek(+e.target.value/1000);
  $("finish").onclick=scene.skip;
  $("next").onclick=onward;
  $("opponent").onclick=()=>watch(1,0);
  $("before").onclick=()=>watch(view().turn,view().index-1);
  $("after").onclick=()=>watch(view().turn,view().index+1);
  $("receive").onclick=()=>{if(match.receive()){draw("pad");getReady()}};
  $("sound").onclick=()=>{
    sound=!sound;
    if(sound)signal("on");else bells.quiet();
    notify();
  };
  $("restore").onclick=$("screen").onclick=()=>frame(!framed);
  for(const id of ["zoom","follow","motion"])$(id).onclick=()=>toggle(id);
  $("extra").onclick=sheet.customize;$("match").onclick=sheet.match;
  $("route").onclick=$("routes").onclick=sheet.list;
  $("help").onclick=sheet.instructions;$("model").onclick=sheet.rules;
  $("start-over").onclick=sheet.again;
  $("invite").onclick=()=>sheet.manual(address(view().course.tag));

  function open(request){
    live=true;clear();
    if(match&&request===hash()){draw();return}
    const data=decode(stations,request);
    if(!data){
      text("warning","이 주소의 관측 시각 또는 도전 기록을 확인할 수 없어 첫 코스를 열었어요.");
      hide("warning",false);
    }
    const {course,inputs}=data||decode(stations,"#post/1");
    pictures=new WeakMap();
    match=session(course,inputs);draw();
  }
  function close(){
    stop();live=false;generation++;
    if(framed)frame(false);
    sheet.close();scene.close();bells.quiet();
  }
  return {open,close,hash,pause,text:()=>"바람 우체국 · "+view().course.title+(hash().includes("/v1/")?" · 기록 대결":"")};
}
