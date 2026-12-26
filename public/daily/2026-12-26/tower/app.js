import {records} from "../archive.js";
import {dayTitle,time} from "../model.js";
import {soundscape} from "../flight/audio.js";
import {chartMap} from "./board.js";
import {operations,chapterOf} from "./campaign.js";
import {boardKey,compareDays,gameHash,grade,guide,inspect,otherDay,readHash,readKey,suggestions,tally} from "./game.js";
import {destination,evaluate,shielded} from "./planner.js";
import {STORAGE} from "./log.js";
import {fleet} from "../fleet.js";
import {prize} from "./prize.js";
import {bar,buildFlags,el,flags,html,locate,note,pressed,text,ticket} from "./ticket.js";
import {crossroads,whereLost} from "./debrief.js";
import {analysis,dayChooser,forkReport,journey,opsMenu,progress,receipt,story,weatherTable} from "./brief.js";
import {icon,pad,populate} from "./panel.js?v=9";

export function tower({stations,tease,remember}){
  const host=el("app"),help=populate(host);
  const team=fleet(stations),{log,get}=team,reward=prize(team),sound=soundscape(),dialog=el("dialog");
  const map=chartMap(el("map"),locate);
  let board,plan,state,options=[],pick=null,tip=null,busy=false,better=false,serial=0,active=false;
  let mode="",part=0,menuDay="now",weatherIndex=0,weatherDay="now";
  const key=()=>boardKey(board.spec.number,board.day);
  const hash=()=>gameHash(board.spec.number,board.day);
  const secondary=()=>get(board.spec.number,otherDay(board.day));
  const sameOrder=s=>compareDays(board,s,secondary());
  const personal=()=>evaluate(board,log.data.records[key()]?.plan);
  const announce=value=>text("live",value);
  const fx=type=>{
    if(!log.data.sound||document.hidden)return;
    if(sound.toggle(true))sound.event({type,chain:state.step,centered:true});
  };
  function stored(){
    text("storage",log.stored()?"":"브라우저 저장이 막혀 있어요. 지금 연 탭에서만 이어 할 수 있어요.");
    el("storage").hidden=log.stored();
    html("sound",icon(log.data.sound?"sound":"mute"));
    pressed("sound",log.data.sound);
  }
  function hide(){
    if(dialog.open)dialog.close();
    mode="";map.freeze(false);
  }
  function popup(id,title,content){
    mode=id;
    text("modal-name",title);html("content",content);
    dialog.dataset.mode=id;
    if(!dialog.open){
      map.freeze(true);dialog.showModal();
    }
    dialog.scrollTop=0;
  }
  function redrawMenu(){
    popup("jobs","작전 선택",opsMenu(board,log.data,menuDay,part));
  }
  function menu(){
    log.refresh();menuDay=board.day;part=chapterOf(board.spec.number);
    redrawMenu();
  }
  function weather(){
    popup("weather","시간별 관측표",weatherTable(board,state,weatherIndex,weatherDay));
  }
  function table(){
    weatherDay=board.day;weatherIndex=pick?.to??state.at;
    weather();
  }
  function study(saved=false){
    const trace=saved?personal():state;
    if(!trace?.step)return;
    const report=trace.done?forkReport(board,crossroads(board,secondary()),whereLost(board,trace)[0],saved):"";
    popup(saved?"record":"analysis",saved?"내 최저 경로":"항로 분석",analysis(board,trace,sameOrder(trace),saved,report));
  }
  function displaySelection(){
    flags(board,state,options,pick);
    if(pick){
      ticket(board,state,pick,options.length,busy);
      note(board,state,pick,tip,busy);
    }
    map.show(board,state,pick);
  }
  function stats(){
    const sum=tally(log.data.records,board.day);
    text("badge",dayTitle(board.day)+" · 완료 "+sum.total+"/24 · 별 "+sum.signals+"/72");
    html("progress",progress(board,log.data));reward.drawPrize(board);
    stored();
  }
  function display(){
    tip=null;
    options=suggestions(board,state);
    const [id,hour]=board.spec.watch;
    // A marked observation is previewed when it is one move away. On other
    // turns start with the cheapest single leg, which need not be the best trip.
    const watched=hour===board.start+state.step+1&&options.find(x=>board.nodes[x.to].id===id);
    pick=watched||[...options].sort((a,b)=>a.cost-b.cost)[0]||null;
    host.dataset.step=state.step;host.dataset.screen=state.done?"end":"choose";
    host.dataset.operation=key();
    host.dataset.packs=String(!!board.packs);
    bar(board,state);stats();
    for(const k of ["ticket","message"])el(k).hidden=state.done;
    el("end").hidden=!state.done;
    if(state.done)html("end",receipt(board,state,sameOrder(state),grade(board,state),better));
    else el("end").replaceChildren();
    for(const k of ["undo","reset","detail"])el(k).disabled=!state.step;
    el("hint").disabled=state.done;
    displaySelection();
    html("stops",journey(board,state));
    el("stops").scrollLeft=el("stops").scrollWidth;
  }
  function choose(index,guard=false,advice=null){
    if(busy||state.done)return;
    const selected=inspect(board,state,index,guard);
    if(!selected)return;
    tip=advice;pick=selected;
    displaySelection();
    announce(advice?el("notice").textContent:
      board.nodes[index].name+" "+time(board.start+state.step+1)+" 도착, 에너지 "+pick.cost+" 소모, 남은 에너지 "+pick.remaining);
  }
  function follow(step,focus){
    if(busy||!pick||options.length<=1)return;
    const at=options.findIndex(v=>v.to===pick.to);
    choose(options[(at+step+options.length)%options.length].to);
    if(focus)el("nodes").children[pick.to].focus({preventScroll:true});
    fx("switch");
  }
  // On a short screen, selecting a stop brings both the map and the
  // departure button into reach, without hiding the header on arrival.
  function frameBoard(){
    if(!active||state.done||dialog.open)return;
    const r=host.querySelector(".t-board").getBoundingClientRect();
    const button=el("launch").getBoundingClientRect();
    if(button.bottom+6>innerHeight||r.top<-20&&r.height<innerHeight){
      const by=Math.max(button.bottom+7-innerHeight,Math.min(r.top,r.bottom+4-innerHeight));
      if(Math.abs(by)>2)window.scrollBy({top:by,behavior:"instant"});
    }
  }
  function change(next){
    const outcome=log.record(board,next);
    if(!outcome)return false;
    state=outcome.state;better=outcome.better;plan=next;
    display();
    return true;
  }
  function busyMode(on){
    busy=on;
    if(on)host.dataset.screen="flying";
    for(const k of ["undo","reset","hint","table","date","select","help","detail"])el(k).disabled=on;
    el("nodes").inert=on;
    el("reward").inert=el("journey").inert=el("progress").inert=el("story").inert=on;
  }
  async function launch(){
    if(busy){map.finish();return}
    if(!pick||!active)return;
    const id=serial,code=pick.code;
    fx(pick.enabled?"shield":"pulse");
    busyMode(true);
    note(board,state,pick,null,true);ticket(board,state,pick,options.length,true);
    const arrived=await map.travel();
    if(serial!==id||!active)return;
    busyMode(false);
    const frame=chapterOf(board.spec.number)+1,unlocked=team.status(frame).open;
    if(!arrived||!change([...plan,code])){display();return}
    if(state.done){
      const stars=grade(board,state);
      fx(stars?"win":"finish");
      const bonus=stars&&!unlocked&&team.status(frame).open?", 새 기체 "+reward.announce(frame)+" 획득":"";
      announce(el("outcome").textContent+", 사용 "+state.spent+" / "+board.budget+", 별 "+stars+"개"+bonus);
      el("outcome").focus({preventScroll:true});
      const box=el("end").getBoundingClientRect();
      if(box.top>=innerHeight-155||box.bottom>innerHeight+40)el("end").scrollIntoView({block:"nearest",behavior:"instant"});
    }else{
      fx("gate");frameBoard();
      announce(board.nodes[state.at].name+" 도착 · "+time(board.start+state.step)+" · 남은 에너지 "+(board.budget-state.spent));
    }
  }
  function rewind(keep){
    if(busy||!Number.isInteger(keep)||keep<0||keep>=state.step)return;
    const previous=plan[keep];
    hide();change(plan.slice(0,keep));
    choose(destination(previous),shielded(previous));
    fx("switch");
    if(el("map").getBoundingClientRect().bottom<110)el("map").scrollIntoView({block:"center",behavior:"instant"});
    el("launch").focus({preventScroll:true});
  }
  function hint(){
    if(state.done||busy)return;
    const move=guide(board,plan);
    if(move.remove){
      tip=move;note(board,state,pick,tip,false);announce(el("notice").textContent);
    }else{
      choose(destination(move.code),shielded(move.code),move);
      frameBoard();
    }
    fx("ready");
  }
  function repair(){
    const advice=guide(board,plan);
    if(advice?.remove){rewind(state.step-advice.remove);hint()}
  }
  function reset(){
    if(!state.step||busy)return;
    if(state.done){restart();return}
    popup("confirm","처음부터 시작할까요?",'<p>'+board.spec.name+'의 진행 중인 경로를 비웁니다. 완료한 작전과 최고 기록은 그대로 남아요.</p>'+
      '<div class="t-confirm"><button data-action="close">취소</button><button data-action="retry">새로 시작</button></div>');
  }
  function restart(){
    hide();change([]);fx("ready");
    el("select").scrollIntoView({block:"nearest",behavior:"instant"});
    el("select").focus({preventScroll:true});
  }
  async function save(btn,isBest){
    if(btn.disabled)return;
    const trace=isBest?personal():state;
    if(!trace?.done)return;
    const selected=board,report=sameOrder(trace),id=serial;
    btn.disabled=true;
    try{
      const [{saveTower}]=await Promise.all([import("./postcard.js"),document.fonts.ready]);
      if(id!==serial||!active)return;
      await saveTower(selected,trace,report,map.grid());
      tease("항로 카드 저장을 요청했어요");
    }catch{tease("카드를 저장할 수 없어요. 다시 시도해 주세요.")}
    finally{btn.disabled=false}
  }
  function begin(raw){
    const changing=active;
    active=true;serial++;map.finish(false);hide();busyMode(false);
    team.refresh();better=false;
    const recent=readKey(log.data.last);
    const suggested=recent&&log.data.plans[log.data.last]?.length<operations[recent.number-1].ids.length;
    const cfg=readHash(raw)||(suggested?recent:{number:tally(log.data.records).next,day:"now"});
    board=get(cfg.number,cfg.day);
    plan=log.data.plans[key()]||[];
    state=evaluate(board,plan);
    menuDay=cfg.day;part=chapterOf(cfg.number);
    buildFlags(board);html("story",story(board,records));display();remember();
    if(changing)requestAnimationFrame(frameBoard);
    announce(board.spec.name+" · "+dayTitle(board.day)+" "+time(board.start+state.step));
  }
  function close(){
    active=false;serial++;map.close();hide();busyMode(false);sound.dispose();
  }
  el("nodes").onclick=e=>{
    const btn=e.target.closest("[data-stop]");
    if(btn&&!btn.disabled&&!busy){
      if(+btn.dataset.stop!==pick?.to){choose(+btn.dataset.stop);fx("switch")}
      frameBoard();
    }
  };
  el("nodes").onkeydown=e=>{
    if(busy||state.done||e.altKey||e.ctrlKey||e.metaKey)return;
    const dir={ArrowLeft:-1,ArrowRight:1,ArrowDown:1,ArrowUp:-1}[e.key];
    if(dir){e.preventDefault();follow(dir,true)}
  };
  el("nodes").onfocusin=e=>{
    if(e.target.matches(":focus-visible")&&e.target.dataset.stop!=null&&+e.target.dataset.stop!==pick?.to)choose(+e.target.dataset.stop);
  };
  el("launch").onclick=launch;
  el("prev").onclick=()=>{follow(-1,false);frameBoard()};
  el("next").onclick=()=>{follow(1,false);frameBoard()};
  el("shield").onclick=()=>{
    if(!pick||busy)return;
    choose(pick.to,!pick.enabled);fx(pick.enabled?"shield":"switch");
  };
  el("correct").onclick=repair;
  el("undo").onclick=()=>rewind(plan.length-1);
  el("reset").onclick=reset;
  el("hint").onclick=hint;
  el("select").onclick=menu;
  el("date").onclick=()=>popup("dates","작전 날짜",dayChooser(board,log.data));
  el("help").onclick=()=>popup("help","관제탑 이용 방법",help);
  el("sound").onclick=()=>{
    const on=!log.data.sound;
    if(on&&!sound.toggle(true)){tease("이 브라우저에서 소리를 쓸 수 없어요");return}
    if(!on)sound.toggle(false);
    log.sound(on);stored();fx("switch");
  };
  el("detail").onclick=()=>study();
  el("table").onclick=table;
  el("dismiss").onclick=hide;
  dialog.addEventListener("cancel",e=>{e.preventDefault();hide()});
  dialog.addEventListener("close",()=>{if(!dialog.open){mode="";map.freeze(false)}});
  dialog.addEventListener("click",e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)hide();
  });
  dialog.addEventListener("change",e=>{
    if(e.target.id==="t-table-place"){weatherIndex=Number(e.target.value);weather();el("table-place").focus()}
  });
  host.addEventListener("click",e=>{
    if(busy||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
    const button=e.target.closest("a,button");
    if(!button||button.disabled)return;
    const data=button.dataset;
    if(data.job){
      if(button.hash===location.hash){e.preventDefault();hide()}
      return;
    }
    if(data.part||data.date){
      if(data.part)part=Number(data.part);
      if(data.date)menuDay=data.date;
      redrawMenu();
      const target=data.part?'[data-part="'+part+'"]':'[data-date="'+menuDay+'"]';
      dialog.querySelector(target).focus({preventScroll:true});
    }else if(data.weather){
      weatherDay=data.weather;weather();
      dialog.querySelector('[data-weather="'+weatherDay+'"]').focus({preventScroll:true});
    }else if(data.fix){rewind(Number(data.fix));hint()}
    else if(data.cut)rewind(Number(data.cut));
    else switch(data.action){
      case "close":hide();break;
      case "retry":restart();break;
      case "record":study(true);break;
      case "details":study();break;
      case "menu":menu();break;
      case "rewind":repair();break;
      case "save":case "save-best":void save(button,data.action==="save-best");break;
    }
  });
  window.addEventListener("storage",e=>{
    if(active&&e.key===STORAGE&&log.refresh()){
      stats();
      if(mode==="jobs")redrawMenu();
    }
  });
  return {open:begin,close,hash,pause:()=>map.finish(),text:()=>"한파 관제탑 · "+dayTitle(board.day)+" · 작전 "+pad(board.spec.number)+" "+board.spec.name};
}
