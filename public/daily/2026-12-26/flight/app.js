import {CANONICAL,dayTitle,windName,display} from "../model.js";
import {buildPanel,icon} from "./panel.js?v=9";
import {fleet,models,readHangar} from "../fleet.js";
import {hangar,finishFor} from "./hangar.js";
import {journal,alternate,$,fill,digits,number} from "./journal.js?v=9";
import {liveries,logbook,progress,recordFlight} from "./pilot.js?v=7";
import {missions,parseRoute,routeHash,routeFor,fromStation,flightName,weatherText} from "./missions.js";
import {makeCourse,keyFor} from "./course.js";
import {viewSize,frameView} from "./view.js";
import {begin,results,pulse} from "./simulation.js?v=5";
import {tape} from "./tape.js";
import {demoHash,demoRoute,demonstrate} from "./demo.js";
import {overlays} from "./effects.js?v=5";
import {soundscape} from "./audio.js";
import {academy} from "./academy.js";
import {lessonHash,lessonRoute,startLesson,trainFrame} from "./lesson.js";
import {controls} from "./controls.js?v=5";

export function flight({stations,go,find,tease,remember,atMap}){
  const root=document.getElementById("flight-app");
  buildPanel(root);
  const stage=$("stage"),audio=soundscape(),book=logbook(stations),pilot=book.data;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const team=fleet(stations);
  const ui=journal({stations,book,select,equipped:()=>models[team.active()].name});
  const bay=hangar({stations,team,book,reduced,show:ui.show,apply:paint,remember,onClose:shared=>{
    if(!open||state!=="lobby")return;
    if(shared&&readHangar(location.hash)!=null){remember();$("hangar").focus({preventScroll:true})}
    wake();
  }});
  const fx=overlays($("air"));
  const color=()=>finishFor(team.active(),pilot.skin);
  const active=()=>state==="play"||state==="count";
  let open=false,state="lobby",chosen,course,run,story,custom,next;
  let recording,viewer,loadingReview=false,fromReview,pendingDemo=null;
  let size,view,gfx,rendererId=0,loading=false,loaded=false,painting=false;
  let raf=0,visible=true,dirty=true,frameTime,elapsed=0,clock=0,lastTick=0,notice=0;
  let graphicsScale=1,samples=0,startSample=0,trace=null;
  const isolated=[];
  let school,pendingLesson,reserved=null;
  const trainingHash=()=>{
    const {num,speed}=school.settings();
    return lessonHash(chosen,num,speed);
  };
  const control=controls(stage,{state:()=>state,view:()=>view,run:()=>run,boost,halt,resume,skip,home:()=>reserved?leaveAcademy():home(),reviewKey:e=>viewer?.key(e)});
  function listen(el,fn){$(el).onclick=fn}
  function save(){book.save();$("storage").hidden=book.stored()}
  function sounds(){
    for(const el of [$("audio"),$("in-audio")]){
      const label=pilot.sound?"소리 끄기":"소리 켜기";
      el.title=label;el.setAttribute("aria-label",label);el.setAttribute("aria-pressed",pilot.sound);
      el.innerHTML=icon(pilot.sound?"sound":"mute");
    }
  }
  function sound(on){
    pilot.sound=audio.toggle(on);sounds();
    if(on&&!pilot.sound){
      if(active())message("소리를 재생할 수 없어요.");else tease("소리를 재생할 수 없어요.");
    }
  }
  function switchSound(){
    sound(!pilot.sound);audio.event({type:"switch"});save();
    if(active())stage.focus({preventScroll:true});
  }
  function ready(){
    const waiting=!loaded||!course?.weather;
    $("class").disabled=waiting;$("class").hidden=!course?.weather;
    $("start").disabled=waiting;$("practice").disabled=waiting;$("demo").disabled=waiting;
    $("start").querySelector("span").textContent=loaded?"비행 시작":"출발 준비 중";
  }
  function replaceSurface(){
    const old=$("world"),copy=old.cloneNode(false);
    copy.removeAttribute("width");copy.removeAttribute("height");
    old.removeEventListener("webglcontextlost",lost);
    old.replaceWith(copy);return copy;
  }
  function lost(e){
    e.preventDefault();
    if(open)void prepare(true);
  }
  function release(){
    rendererId++;loading=false;loaded=false;
    if(gfx){
      const isGl=gfx.kind==="webgl";
      const canvas=$("world");
      const gl=isGl?canvas.getContext("webgl2"):null;
      try{gfx.dispose()}catch{/* A lost context may already be detached. */}
      gfx=null;replaceSurface();
      if(gl&&!gl.isContextLost())gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
    delete stage.dataset.renderer;
  }
  async function prepare(flat=false){
    if(flat){
      halt();release();replaceSurface();
    }
    if(gfx||loading||!open)return;
    const id=++rendererId;
    const alive=()=>open&&id===rendererId;
    loading=true;loaded=false;ready();
    fill("status","");
    try{
      const canvas=$("world");
      if(flat)throw new Error("2D");
      const context=canvas.getContext("webgl2",{alpha:false,antialias:true,powerPreference:"high-performance"});
      if(!context)throw new Error("WebGL unavailable");
      const {hardware}=await import("./renderer.js?v=9");
      if(!alive())return;
      canvas.addEventListener("webglcontextlost",lost);
      gfx=hardware(canvas,context);
    }catch{
      if(!alive())return;
      try{
        const {software}=await import("./software.js?v=9");
        if(!alive())return;
        gfx=software(replaceSurface());
      }catch{
        if(!alive())return;
        loading=false;
        fill("status","비행 화면을 불러오지 못했어요. 다시 시도해 주세요.");
        $("start").disabled=false;$("start").querySelector("span").textContent="다시 불러오기";
        return;
      }
    }
    if(!alive())return;
    loading=false;loadScene();
  }
  function loadScene(){
    if(!gfx||!course)return;
    try{
      gfx.load(course,color());
      graphicsScale=1;
      resize();render();
      if(!gfx)return;
      loaded=true;stage.dataset.renderer=gfx.kind;
      ready();wake();
      if(pendingLesson?.route===chosen&&state==="lobby"){
        const pending=pendingLesson;pendingLesson=null;enterAcademy(pending);
      }else if(pendingDemo===chosen&&state==="lobby"){pendingDemo=null;void preview()}
    }catch{
      if(gfx?.kind==="webgl")void prepare(true);
      else fill("status","비행 화면을 준비할 수 없습니다.");
    }
  }
  function resize(){
    const width=stage.clientWidth,height=stage.clientHeight;
    if(!width||!height)return;
    size=viewSize(width,height);
    view=frameView(size,run?.x,run?.y,run?"play":"lobby");
    dirty=true;
  }
  function render(){
    if(!gfx||!size||!open)return;
    const review=state==="review",shown=review?viewer.frame():run;
    view=frameView(size,shown?.x,shown?.y,shown?"play":"lobby");
    const maxPixels=gfx.kind==="webgl"?2400000:1450000;
    const ratio=Math.min(window.devicePixelRatio||1,2,Math.sqrt(maxPixels/(view.width*view.height)));
    const t=shown?.time??(reduced.matches?0:elapsed);
    try{
      const panes=review&&viewer.split();
      const pixel=review&&!viewer.playing()?ratio:Math.max(.59,ratio*graphicsScale);
      if(panes){
        gfx.split(panes,pixel);
        fx.split(panes,Math.min(2,ratio),!reduced.matches);
      }else{
        gfx.frame(view,shown,t,!review&&pilot.ghost?trace:null,pixel);
        if(review)fx.review(shown,viewer.events());
        fx.frame(view,shown,color(),Math.min(2,ratio),!reduced.matches);
      }
      dirty=false;
    }catch(error){
      if(gfx?.kind==="webgl")void prepare(true);
      else throw error;
    }
  }
  function wake(){
    if(!raf&&open&&gfx&&!document.hidden)raf=requestAnimationFrame(animate);
  }
  function stop(){
    cancelAnimationFrame(raf);raf=0;frameTime=undefined;
  }
  function budget(timestamp){
    if(!samples){startSample=timestamp;samples=1;return}
    if(timestamp-startSample<2250){samples++;return}
    const rate=1000*samples/(timestamp-startSample);
    if(rate<33&&graphicsScale>.54)graphicsScale=Math.max(.53,graphicsScale*.83);
    else if(rate>55&&graphicsScale<1)graphicsScale=Math.min(1,graphicsScale+.057);
    samples=0;
  }
  function animate(timestamp){
    raf=0;
    if(!open||!gfx||document.hidden)return;
    const delta=frameTime===undefined?0:Math.max(0,(timestamp-frameTime)*.001);
    const idle=state==="lobby";
    if(idle&&($("paints").open||(!dirty&&(!visible||reduced.matches)))){frameTime=undefined;return}
    if(!dirty&&idle&&delta<.04){wake();return}
    frameTime=timestamp;
    if(idle)elapsed+=Math.min(.1,delta);
    if(state==="count"){
      clock-=Math.min(delta,.1);
      if(clock<=0)skip();else tick();
    }else if(state==="play"){
      if(delta>.7){halt();return}
      budget(timestamp);
      if(run.drill)trainFrame(run,control.read(),delta);
      else recording.step(run,control.read(),delta);
      for(const e of run.signals.splice(0)){
        if(run.events&&["miss","hit","gate","shield"].includes(e.type))run.events.push(e);
        fx.add(run,e);audio.event(e);
        if(e.type==="pulse")message("집중 비행 · 1회 보호");
        else if(e.type==="ready")message("집중 충전 완료");
        else if(e.type==="restore")message("연습용 열 보충");
      }
      audio.update(run);meters();
      if(notice&&run.elapsed>=notice){notice=0;$("notice").hidden=true}
    }
    if(state==="review"&&viewer.playing()){
      budget(timestamp);viewer.tick(Math.min(delta,.11));
      dirty=true;
    }
    if(dirty||idle||state==="play")render();
    if(state==="play"&&run.status!=="flying")finish();
    if(active()||idle&&visible&&!reduced.matches||state==="review"&&viewer.playing())wake();
  }
  function switchState(value){
    state=value;stage.dataset.screen=state;
    $("home").hidden=state!=="lobby";
    $("instruments").hidden=!active();
    $("counting").hidden=state!=="count";
    $("break").hidden=state!=="pause";
    $("end").hidden=state!=="end";
    $("academy").hidden=state!=="academy";
    $("review").hidden=state!=="review";
    document.body.classList.toggle("f-active",state!=="lobby");
    if(state==="lobby"){
      for(const el of isolated.splice(0))el.inert=false;
    }else if(!isolated.length){
      for(let node=stage;node&&node!==document.body;node=node.parentElement){
        for(const el of node.parentElement.children){
          if(el===node||el.inert||el.matches("script,link,dialog,style"))continue;
          el.inert=true;isolated.push(el);
        }
      }
    }
    samples=0;frameTime=undefined;
    resize();wake();
  }
  function select(route,update=true){
    if(!open||state!=="lobby")return;
    if(update){pendingDemo=null;pendingLesson=null}
    chosen=route;
    if(chosen.index>=0)story=route;else custom=route;
    course=makeCourse(stations,route);
    ui.lobby(course);ready();
    loadScene();
    if(update){remember();audio.event({type:"switch"})}
  }
  function paint(index,frame,route){
    book.refresh();team.refresh();
    if(liveries[index]?.count>progress(pilot).count||!liveries[index]||!team.select(frame))return false;
    pilot.skin=index;save();
    if(route)select(route,false);else{ui.lobby(course);loadScene()}
    if(!team.stored())$("storage").hidden=false;
    audio.event({type:"switch"});
    return true;
  }
  function meters(){
    const c=run.course,w=c.weather;
    const lesson=run.drill,from=lesson?.distance||0;
    const ratio=(run.distance-from)/(c.length-from);
    fill("count",run.caught);
    fill("goal","/ "+(lesson?c.need:c.rings.length)+(run.caught>=c.need?" ✓":""));
    $("goal").classList.toggle("met",run.caught>=c.need);
    fill("score",number(run.score));
    fill("chain",run.chain>=2?run.chain+" 연속":"");
    fill("left",Math.ceil(run.energy)+"%");
    $("energy").style.transform="scaleX("+(run.energy/100)+")";
    $("energy").parentElement.classList.toggle("low",run.energy<=23);
    $("completion").style.transform="scaleX("+ratio+")";
    $("completion").nextElementSibling.style.left=(ratio*100)+"%";
    const ready=run.focus>=100&&run.boost===0;
    const meter=$("boost");
    meter.style.setProperty("--charge",run.focus+"%");
    meter.setAttribute("aria-disabled",!ready);
    meter.classList.toggle("engaged",run.boost>0);
    const label=ready?"집중":run.boost>0?Math.ceil(run.boost)+"초":Math.floor(run.focus)+"%";
    const caption=meter.querySelector("span");
    if(caption.textContent!==label)caption.textContent=label;
    const direction=Math.abs(w.cross)<.7?"":run.wind>0?" →":" ←";
    fill("flow",windName(w.dir)+" "+display(w.speed,"m/s")+direction);
    if(lesson)fill("distance-title",lesson.speed+"× 훈련 · "+Math.min(lesson.last,run.next+1)+"번");
    else fill("distance-title",(run.practice?"연습 · ":"")+(c.quick?dayTitle(c.route.day):"임무 "+digits(c.index+1))+" · "+Math.floor(ratio*100)+"%");
  }
  function message(text){
    fill("notice",text);$("notice").hidden=false;notice=run.elapsed+1.23;
  }
  function boost(){
    if(state!=="play")return;
    if(!(run.drill?pulse(run):recording.focus(run))&&run.boost===0)message("집중 충전 중 · "+Math.floor(run.focus)+"%");
    stage.focus({preventScroll:true});
  }
  // Keep the original flight and tape intact while practicing, including
  // the timeline position that led to this drill. No writes to the logbook.
  function enterAcademy(options){
    if(!loaded||!course?.weather||reserved)return;
    const origin=state,paired=origin==="review"?viewer.suspend():false;
    reserved={origin,original:run,trace,paired,direct:!!options?.route};
    school??=academy($("academy"),{
      back:leaveAcademy,launch:launchLesson,change:remember,
      full:()=>{home(false);remember();start(false)},
      link:()=>CANONICAL+trainingHash()
    });
    control.reset();fx.reset();audio.silence();ui.hideAll();
    switchState("academy");
    school.open(course,run?.events||[],origin,options);
  }
  function resumeAcademy(){
    if(!reserved)return;
    control.reset();fx.reset();audio.silence();switchState("academy");
    $("academy").scrollTop=0;
    document.getElementById("a-start").focus({preventScroll:true});
  }
  function leaveAcademy(){
    if(!reserved)return;
    const {origin,original,paired,direct}=reserved;
    trace=reserved.trace;reserved=null;
    control.reset();fx.reset();audio.silence();
    run=original;switchState(origin);
    if(origin==="review")viewer.restore(paired);
    remember();render();
    if(origin==="review")document.getElementById("v-stats").focus({preventScroll:true});
    else $(origin==="end"?"drill":direct?"start":"class").focus({preventScroll:origin!=="lobby"||direct});
  }
  function launchLesson(){
    if(!reserved||!loaded)return;
    const {num,speed}=school.settings();
    if(pilot.sound)sound(true);
    control.reset();fx.reset();trace=null;
    run=startLesson(course,num,speed);
    const {first,last}=run.drill;
    const section=first+"–"+last+"번 고리 · "+speed+"× 훈련";
    fill("at",course.station.name+" "+course.hour+"시 · "+display(course.weather.air,"°C"));
    fill("how",section);fill("aim",section);
    notice=0;$("notice").hidden=true;
    meters();switchState("count");render();clock=1.96;lastTick=0;tick();
    stage.focus({preventScroll:true});
  }
  function start(practice=false){
    if(!loaded){void prepare();return}
    if(!course.weather)return;
    if(pilot.sound)sound(true);
    ui.hideAll();control.reset();fx.reset();
    viewer?.clear();recording=tape();
    run=begin(course,{practice});run.events=[];
    trace=pilot.records[keyFor(course)]?.trace||null;
    const {station,hour,weather,need}=course;
    fill("at",station.name+" "+hour+"시 · "+display(weather.air,"°C"));
    fill("how",(practice?"연습 · ":"")+"드래그 또는 방향키로 조종 · 고리 "+need+"개 통과");
    fill("aim",course.title+" · 고리 "+need+"개 통과 후 완주");
    notice=0;$("notice").hidden=true;
    meters();
    switchState("count");
    render();clock=2.96;lastTick=0;tick();
    stage.focus({preventScroll:true});
  }
  function tick(){
    const value=Math.ceil(clock);
    if(value===lastTick)return;
    lastTick=value;fill("tick",value);
    audio.event({type:"tick"});
  }
  function skip(){
    if(state!=="count")return;
    switchState("play");
    stage.focus({preventScroll:true});
    audio.event({type:"tick",go:true});
  }
  function halt(){
    if(state==="review")viewer.pause();
    if(!open||!active())return;
    control.reset();audio.silence();
    switchState("pause");
    $("ghost").setAttribute("aria-pressed",pilot.ghost);
    $("ghost").hidden=!!run?.drill;
    $("leave").innerHTML=icon("back")+(run?.drill?" 훈련 설정으로":" 임무 선택으로");
    $("break").scrollTop=0;
    $("resume").focus({preventScroll:true});
  }
  function resume(){
    if(state!=="pause"||!loaded)return;
    if(pilot.sound)sound(true);
    clock=1;lastTick=0;control.reset();
    fill("how",weatherText(course.weather));
    switchState("count");tick();stage.focus({preventScroll:true});
  }
  function finish(){
    control.reset();audio.silence();
    if(run.drill){
      audio.event({type:"finish"});fx.reset();switchState("academy");
      school.done(run);
      return;
    }
    book.refresh();
    const result=results(run),entry=recordFlight(pilot,run);
    if(entry)save();
    if(course.quick)next=alternate(course);
    else if(course.index<missions.length-1)next=routeFor(course.index+1);
    else next=entry?.after.count<missions.length?routeFor(entry.after.next):null;
    ui.receipt(run,result,entry,next);
    audio.event({type:result.clear?"win":"finish"});
    switchState("end");
    $("end").scrollTop=0;
    $("end-title").focus({preventScroll:true});
  }
  function leaveReview(){
    if(run?.demo){home(false);remember();$("demo").focus({preventScroll:true});return}
    viewer.leave();fx.reset();
    switchState("end");
    fromReview.focus({preventScroll:true});
  }
  async function reviewModule(){
    if(viewer)return;
    const {reviewRoom}=await import("./review.js?v=7");
    viewer??=reviewRoom($("review"),{
      close:leaveReview,reduced,
      drill:num=>enterAcademy({num}),
      request:()=>{dirty=true;wake()},
      follow:hash=>{home(false);go(hash)},
      launch:()=>{if(run?.demo){home(false);remember();start(false)}}
    });
  }
  async function preview(){
    const reference=course;
    try{
      await reviewModule();
      if(!open||course!==reference||state!=="lobby")return;
      const sample=demonstrate(reference);
      viewer.prepare(sample.run,sample.recording.frames);
      run=sample.run;recording=sample.recording;
      control.reset();fx.reset();ui.hideAll();audio.silence();
      switchState("review");viewer.enter(false);
    }catch{
      if(!open||course!==reference)return;
      if(run?.demo)home(false);
      remember();tease("시범을 열 수 없어요. 잠시 후 다시 시도해 주세요.");
    }
  }
  async function review(analysis){
    if(state!=="end"||loadingReview||!recording)return;
    const current=run;
    fromReview=$(analysis?"analyze":"rewatch");
    loadingReview=true;
    try{
      await reviewModule();
      if(state!=="end"||current!==run)return;
      viewer.prepare(current,recording.frames);
      fx.reset();switchState("review");
      viewer.enter(analysis);
    }catch{
      if(current===run){
        if(state==="review")leaveReview();
        fill("file-note","다시 보기를 열지 못했어요. 잠시 후 다시 시도해 주세요.");
      }
    }finally{loadingReview=false}
  }
  function home(focus=true){
    reserved=null;pendingLesson=null;
    viewer?.clear();recording=null;
    control.reset();audio.silence();
    fx.reset();run=null;trace=null;
    switchState("lobby");ui.lobby(course);ready();
    if(focus)$("start").focus({preventScroll:true});
  }
  function forward(){
    const {practice}=run,cleared=results(run).clear;
    if(practice){start(false);return}
    if(!cleared){start(true);return}
    home(false);
    if(next){select(next);$("start").focus({preventScroll:true})}
    else ui.log(course);
  }
  function portrait(){
    // The WebGL drawing buffer is ephemeral. Copy the selected craft and
    // scenery synchronously, then restore the frozen game before painting.
    const canvas=document.createElement("canvas");
    canvas.width=1080;canvas.height=570;
    const v=frameView(viewSize(canvas.width,canvas.height),0,0,"lobby");
    try{
      gfx.frame(v,null,.31,null,1);
      canvas.getContext("2d").drawImage($("world"),0,0);
      return canvas;
    }finally{render()}
  }
  async function exportFlight(){
    const flight=run;
    if(!flight||painting)return;
    painting=true;$("export").disabled=true;fill("file-note","기록 카드를 만들고 있어요.");
    try{
      const [{flightCard}]=await Promise.all([import("./flight-card.js?v=9"),document.fonts.ready]);
      if(flight!==run||state!=="end")return;
      await flightCard(flight,color(),portrait());
      if(flight===run)fill("file-note","QR이 있는 기록 카드 저장을 요청했어요.");
    }catch{
      if(flight===run)fill("file-note","기록 카드를 저장하지 못했어요. 다시 시도해 주세요.");
    }finally{painting=false;$("export").disabled=false}
  }
  function map(){
    if(state!=="lobby")home(false);
    go({id:chosen.id,hour:chosen.hour,metric:1,day:chosen.day});
  }
  function onVisibility(){
    if(document.hidden){halt();stop();audio.silence()}
    else {resize();wake()}
  }
  function onResize(){if(open){resize();wake()}}
  const resizeObserver=new ResizeObserver(onResize);
  const visibilityObserver=new IntersectionObserver(entries=>{
    visible=entries.at(-1).isIntersecting;
    if(visible)wake();
  });
  function enter(hash){
    book.refresh();team.refresh();open=true;visible=true;
    if(state!=="lobby")home(false);
    ui.hideAll();control.enable();
    window.addEventListener("blur",halt);
    window.addEventListener("pagehide",halt);
    window.addEventListener("resize",onResize);
    document.addEventListener("visibilitychange",onVisibility);
    reduced.addEventListener("change",onResize);
    resizeObserver.observe(stage);visibilityObserver.observe(stage);
    pendingLesson=lessonRoute(hash,stations);
    pendingDemo=demoRoute(hash,stations);
    const frame=readHangar(hash);
    const route=frame!=null?routeFor(models[frame].mission-1):pendingLesson?.route||pendingDemo||parseRoute(hash,stations,progress(pilot).next);
    sounds();select(route,false);void prepare();
    if(frame!=null)bay.open(frame);
  }
  function close(){
    if(!open)return;
    open=false;
    control.off();ui.hideAll();
    window.removeEventListener("blur",halt);
    window.removeEventListener("pagehide",halt);
    window.removeEventListener("resize",onResize);
    document.removeEventListener("visibilitychange",onVisibility);
    reduced.removeEventListener("change",onResize);
    resizeObserver.disconnect();visibilityObserver.disconnect();
    viewer?.clear();recording=null;
    reserved=null;pendingLesson=null;run=null;trace=null;switchState("lobby");stop();release();audio.dispose();
    fx.reset();
  }
  listen("audio",switchSound);listen("in-audio",switchSound);
  listen("guide",()=>ui.show("help"));listen("in-guide",()=>ui.show("help"));
  listen("journal",()=>ui.log(course));listen("chooser",()=>ui.log(course));listen("hangar",()=>bay.open());
  listen("story",()=>select(story??routeFor(progress(pilot).next)));
  listen("free",()=>select(custom??fromStation(chosen??atMap())));
  listen("prev",()=>select(routeFor(course.index-1)));listen("next",()=>select(routeFor(course.index+1)));
  listen("place",()=>find({title:"비행할 지점 선택",current:chosen.id,
    view:{day:chosen.day,hour:chosen.hour,metric:1},done:id=>select({...chosen,id})}));
  $("hour").onchange=()=>select({...chosen,hour:+$("hour").value});
  $("day").onchange=()=>select({...chosen,day:$("day").value});
  listen("demo",()=>go(demoHash(chosen)));
  listen("class",()=>enterAcademy());listen("drill",()=>enterAcademy());
  listen("start",()=>start());listen("practice",()=>start(true));
  listen("skip",skip);listen("pause",halt);listen("resume",resume);
  listen("boost",boost);listen("retry",()=>start(run.practice));listen("again",()=>run.drill?launchLesson():start(run.practice));
  listen("ghost",()=>{pilot.ghost=!pilot.ghost;$("ghost").setAttribute("aria-pressed",pilot.ghost);save();render()});
  listen("leave",()=>run.drill?resumeAcademy():home());listen("homeward",()=>home());
  listen("rewatch",()=>review(false));listen("analyze",()=>review(true));
  listen("continue",forward);listen("view-map",map);listen("atlas",map);listen("export",exportFlight);
  return {
    open:enter,close,hash:()=>bay.hash()??(reserved?trainingHash():run?.demo?demoHash(chosen):routeHash(chosen)),
    text:()=>"한파 비행대 · "+course.title+" · "+flightName(course.station,chosen)+(course.weather?" · "+course.weather.desc:"")
  };
}
