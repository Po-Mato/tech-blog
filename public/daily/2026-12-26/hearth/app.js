import {clock} from "./weather.js";
import {word} from "./circuit.js";
import {resolve,address,absent,sharePlan,label as room} from "./routes.js";
import {journal} from "./journal.js";
import {session} from "./session.js";
import {theater} from "./stage.js";
import {board,note} from "./board.js";
import {recap,result,watch,watchTemplate,replayURL} from "./outcome.js";
import {chime} from "./chime.js";
import {sheets} from "./sheets.js";
import {template,$,label,text,set,pressed,icon} from "./panel.js";

export function hearth({stations,go,tease,find,remember}){
  set("app",template());
  const app=$("app"),audio=chime(),scene=theater(),log=journal(stations);
  const speeds=[1,1.5,2,.5];
  let stage,game,all,waking=0,tempo=0,focused=false,active=false;
  let writing=false,version=0,restore=0,missingChoice=null;
  const stats=()=>game.stats();
  const say=message=>text("spoken",message);
  const popup=sheets({stations,journal:log,find,pause,latest:()=>({stage,stat:stats()})});
  const fan=()=>all=log.summary();
  const sceneFreeze=()=>scene.rest(writing||!!document.querySelector("dialog[open]"));
  const buttonPause=()=>{
    if(!$("play"))return;
    const name=waking?"멈춤":stats().mark===stage.count-1?"처음부터":"재생";
    set("play",icon(waking?"pause":"play")+name);
    pressed($("play"),!!waking);
  };
  function pause(){
    clearInterval(waking);waking=0;
    if(active)buttonPause();
  }
  function effects(event,detail){
    if(!log.data.sound)return;
    if(!audio.sound(event,detail)){
      log.sound(false);paintSound();tease("이 브라우저에서 소리를 켤 수 없어요.");
    }
  }
  function paintSound(){
    const value=log.data.sound;
    for(const btn of [$("sound"),$("tune")]){
      pressed(btn,value);
      label(btn,value?"발전소 소리 끄기":"발전소 소리 켜기");
      btn.innerHTML=icon(value?"sound":"mute");
    }
  }
  function compact(value){
    focused=value;
    document.body.classList.toggle("ht-focused",value);
    const b=$("focus");pressed(b,value);
    label(b,value?"집중 모드 끝내기":"발전소에 집중");
    b.innerHTML=icon(value?"shrink":"fullscreen");
  }
  function zoom(){
    if(!focused)restore=scrollY;
    compact(!focused);
    window.scrollTo({top:focused?0:restore,behavior:"instant"});
  }
  function share(){
    const s=stats();
    if(!s.run.done)return;
    pause();
    const url=replayURL(stage,s);
    const copy=async()=>{
      try{await navigator.clipboard.writeText(url);tease("완주한 배분 링크를 복사했어요.")}
      catch{
        const d=document.getElementById("manual"),field=d.querySelector("input");
        field.value=url;d.showModal();field.focus();field.select();
      }
    };
    if(!navigator.share){void copy();return}
    navigator.share({title:"한파 발전소",text:room(stage)+" · 불빛 "+s.run.score+"점",url})
      .catch(e=>{if(e.name!=="AbortError")void copy()});
  }
  function personal(s){
    const note=log.stored()?"이 브라우저에 진행 기록을 저장해요.":"저장할 수 없어 이 탭에서만 이어 할 수 있어요.";
    set("personal",(s.win?'<button data-ht-act="best">'+icon("film")+" 내 최고 "+s.win.score+'점 보기</button>':"")+
      '<button data-ht-act="letters">'+icon("letter")+"우편함 "+(all.paired+all.count)+'/32</button><span>'+note+"</span>");
    $("personal").dataset.local=String(log.stored());
  }
  function draw(transition=false){
    const stat=stats();
    board(stations,stage,stat,all,scene,transition);
    if(stat.viewer)watch(stage,stat);
    else if(stat.inactive)result(stage,stat,all);
    else if($("result").firstChild)set("result","");
    const complete=stat.run.done;
    $("review").hidden=!complete;
    if(complete&&$("review").dataset.run!==stat.actions.join(",")){
      recap(stage,stat);$("review").dataset.run=stat.actions.join(",");
    }
    if(!complete)delete $("review").dataset.run;
    personal(stat);
  }
  function describe(){
    const {move,option}=stats();
    if(!move)return;
    say(word(option.id)+". 남을 열 "+move.next.grid.join(", ")+". "+$("message").textContent);
  }
  function select(i,keys=false){
    if(!game.choose(i))return;
    effects("choose",i);draw();describe();
    if(keys)$("send").focus({preventScroll:true});
  }
  function after(shift=false){
    const {row,run,viewer}=stats();
    if(viewer)return;
    fan();draw(shift);
    let message=clock(row.k)+" · 남은 열 "+run.state.grid.join(", ")+" · 불빛 "+run.score+"점";
    if(run.fail||run.done){
      message=run.fail?"열이 부족해 불이 꺼졌어요. 되돌리거나 힌트를 볼 수 있어요.":"완주했어요. 불빛 "+run.score+"점.";
      $("result").focus({preventScroll:true});
    }
    say(message);
  }
  function perform(){
    const {option}=stats();
    const keepFocus=document.activeElement===$("send");
    const turn=game.send();
    if(!turn)return;
    const s=stats();
    effects(turn.failed?"stop":s.run.done?"end":"move",option);
    after(true);
    scene.flash(turn.failed?"열이 부족해요":turn.bonus?"부탁 성공 · +"+turn.points+"점":"불빛 +"+turn.points+"점",turn.failed);
    if(!s.inactive&&keepFocus)$("out-"+s.row.legal[0].main).focus({preventScroll:true});
  }
  function history(redo=false){
    const before=stats();
    const ok=redo?game.redo():game.undo();
    if(!ok)return;
    effects("undo");after(true);
    scene.flash(redo?"다시 실행":"한 시간 전으로");
    if(before.inactive&&!stats().inactive)focusDesk();
  }
  function focusDesk(){
    const btn=app.querySelector("[data-ht-out]:not(:disabled)");
    btn?.focus({preventScroll:true});
    const r=$("desk").getBoundingClientRect();
    if(r.bottom<48||r.top>innerHeight-96||r.top<-60)$("desk").scrollIntoView({block:"nearest",behavior:"instant"});
  }
  function reset(){
    if(!game.reset())return;
    popup.close();after(true);focusDesk();scene.flash("처음부터");
  }
  function hint(){
    const advice=game.hint();if(!advice)return;
    draw();say(advice.parts.join(" "));
    const box=app.querySelector("#ht-desk [data-ht-act=use]");
    box?.focus({preventScroll:true});
    if(box&&box.getBoundingClientRect().bottom>innerHeight)box.scrollIntoView({block:"nearest"});
  }
  function suggest(){
    if(game.use()){
      fan();draw();describe();
      effects("use");$("send").focus({preventScroll:true});
      const r=$("desk").getBoundingClientRect();
      if(r.bottom>innerHeight||r.top<0)$("desk").scrollIntoView({block:"nearest"});
    }
  }
  function change(n,auto=false){
    if(!auto)pause();
    if(!game.seek(n))return;
    draw(auto);
    const s=stats();
    effects("move",s.option);
    say(clock(s.row.k)+" · "+word(s.move.id)+" · 불빛 +"+s.move.points);
    if(n===stage.count-1)pause();
    buttonPause();
  }
  function start(){
    if(waking){pause();return}
    if(stats().mark===stage.count-1)change(0);
    waking=setInterval(()=>{
      if(!active||!stats().viewer||document.hidden||document.querySelector("dialog[open]")){pause();return}
      change(stats().mark+1,true);
    },1730/speeds[tempo]);buttonPause();
  }

  function notify(message){
    const local=$("dialog").open&&$("press-note");
    if(local)local.textContent=message;
    else tease(message);
  }
  async function card(poster=false){
    if(writing||(poster?!all.paired&&!all.count:!stats().run.done))return;
    pause();writing=true;
    const v=version,s=stats(),spec=stage;
    const btn=app.querySelectorAll("[data-ht-act=card],[data-ht-act=poster]");
    btn.forEach(b=>b.disabled=true);sceneFreeze();
    try{
      const photo=poster?null:scene.shot();
      const {publish,publishBook}=await import("./card.js");
      if(v!==version)return;
      if(poster)await publishBook(stations,all);
      else await publish({stage:spec,stat:s,all,image:photo,route:sharePlan(spec.tag,s.actions)});
      if(v===version)notify(poster?"우표첩 PNG를 만들었어요.":"교대일지 PNG를 만들었어요.");
    }catch{
      if(v===version)notify("그림을 저장하지 못했어요. 다시 시도해 주세요.");
    }finally{
      btn.forEach(b=>b.disabled=false);
      writing=false;if(active)sceneFreeze();
    }
  }
  function act(key){
    const s=stats();
    switch(key){
      case "letters":case "agenda":case "book":case "help":case "score":case "free":
        popup.show(key);break;
      case "find":popup.search();break;
      case "cancel":popup.close();break;
      case "replay":case "reset-now":reset();break;
      case "undo":history();break;
      case "tip":hint();break;
      case "use":suggest();break;
      case "dismiss":
        game.dismiss();draw();
        (s.run.fail?$("result").querySelector("[data-ht-act=tip]"):$("tip"))?.focus({preventScroll:true});break;
      case "next":change(s.mark+1);break;
      case "prev":change(s.mark-1);break;
      case "play":start();break;
      case "tempo":{
        const moving=!!waking;pause();tempo=(tempo+1)%speeds.length;
        text("tempo",speeds[tempo]+"×");if(moving)start();break;
      }
      case "card":void card();break;
      case "poster":void card(true);break;
      case "letter":if(stage.number)popup.show("letter",stage.number);break;
      case "missing":if(missingChoice)popup.show("free",missingChoice);break;
      case "watch":go(sharePlan(stage.tag,s.actions));break;
      case "best":if(s.win)go(sharePlan(stage.tag,s.win.actions));break;
      case "link":share();break;
    }
  }
  app.addEventListener("click",e=>{
    if(!active)return;
    const btn=e.target.closest("button");
    if(!btn||btn.disabled)return;
    const {htAct,htGo,htSite,htOut,htTurn}=btn.dataset;
    if(htAct)act(htAct);
    if(htGo){popup.close();go(address(htGo))}
    if(htSite!=null||htOut!=null)select(Number(htSite??htOut));
    if(htTurn!=null)popup.show("agenda",+htTurn);
  });
  function toggle(operation){
    if(operation()){
      effects("use");draw();describe();
    }
  }
  $("flip").onclick=()=>toggle(game.switchSide);
  $("bank").onclick=()=>toggle(game.bank);
  $("undo").onclick=()=>history();
  $("redo").onclick=()=>history(true);
  $("send").onclick=perform;$("tip").onclick=hint;
  for(const key of ["book","free","score","help","agenda","reset"])$(key).onclick=()=>popup.show(key);
  $("route").onclick=()=>popup.show(stage.number?"book":"free");
  $("list").onclick=()=>popup.show("agenda");
  $("current").onclick=()=>popup.show("details");
  $("rule").onclick=()=>popup.show("help");
  $("focus").onclick=zoom;
  $("tune").onclick=$("sound").onclick=()=>{
    log.sound(!log.data.sound);
    if(log.data.sound)effects("on");else audio.quiet();
    paintSound();personal(stats());
  };
  $("desk").addEventListener("keydown",e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||e.isComposing||stats().inactive)return;
    if(/^[123]$/.test(e.key)){
      e.preventDefault();select(+e.key-1,true);
    }
  });
  window.addEventListener("keydown",e=>{
    if(active&&focused&&!e.defaultPrevented&&e.key==="Escape"&&!document.querySelector("dialog[open]"))zoom();
  });
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){pause();audio.quiet()}
  });
  const dialogs=new MutationObserver(()=>{
    if(active){
      if(document.querySelector("dialog[open]"))pause();
      sceneFreeze();
    }
  });
  for(const d of document.querySelectorAll("dialog"))dialogs.observe(d,{attributes:true,attributeFilter:["open"]});
  window.addEventListener("storage",e=>{
    if(!active||e.key&&!e.key.startsWith("coldmap.hearth."))return;
    log.refresh();fan();paintSound();draw();
  });
  function open(hash){
    pause();active=true;version++;tempo=0;
    log.refresh();fan();
    const hit=resolve(stations,hash,all.tag);
    const problem=!hit&&absent(stations,hash);
    missingChoice=problem?.choice??null;
    const initial=hit||resolve(stations,"#hearth/1");
    stage=initial.stage;
    game=session(stage,log,initial.actions);
    scene.flash("");sceneFreeze();
    $("alert").hidden=!!hit;
    if(!hit)text("alert",problem?problem.station.name+" "+clock(problem.missing[0])+" 관측값이 부족해 1장을 열었어요.":
      "교대나 배분 순서를 확인할 수 없어 1장을 열었어요.");
    if(missingChoice)$("alert").insertAdjacentHTML("beforeend",'<button data-ht-act="missing">가능한 구간 고르기 '+icon("right")+'</button>');
    delete $("review").dataset.run;
    set("watch","");set("result","");
    const s=stats();
    if(s.viewer){
      watchTemplate(stage);
      $("seek").oninput=()=>change(+$("seek").value);
    }
    note(stage);paintSound();draw();
    say(room(stage)+" · "+clock(s.row.k));
    remember();
  }
  function close(){
    active=false;version++;popup.close();pause();audio.quiet();scene.close();
    compact(false);
  }
  function hash(){
    const s=stats();
    return s.viewer?sharePlan(stage.tag,s.actions):address(stage.tag);
  }
  return {open,close,pause,hash,text:()=>room(stage)+" · 한파 발전소"+(stats().viewer?" 배분 다시 보기":"")};
}
