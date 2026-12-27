
import {album,letter} from "./mail.js";
import {prints} from "./stamps.js";
import {dayNumber} from "./weather.js";
import {grades} from "./routes.js";
import {book,settings,free,changePeriod} from "./courses.js";
import {help,scoreGuide,timeline,details} from "./reference.js";
import {icon,$,set,text} from "./panel.js";

export function sheets({stations,journal,find,pause,latest}){
  const dialog=$("dialog"),body=$("page"),stack=[];
  const names={letters:"교대 우편함",letter:"마을에서 온 편지",free:"자유 교대",book:"열여섯 마을 이야기",score:"불빛과 별",
    help:"게임 방법",agenda:"교대 시간표",details:"관측과 난방",reset:"처음부터 다시 할까요?"};
  let current=null,draft=null;
  const close=()=>dialog.close();
  function show(page,choice,back=false,restore=null){
    if(!Object.hasOwn(names,page))return;
    const {stage,stat}=latest();
    if(!stage)return;
    const remember=dialog.open&&current?.page===page;
    if(!dialog.open){
      stack.length=0;
      pause();
    }else if(!remember&&!back&&current){
      stack.push({...current,y:dialog.scrollTop,focus:document.activeElement?.id});
      if(stack.length>10)stack.shift();
    }
    const active=body.contains(document.activeElement)?document.activeElement:null;
    const selector=active?.id?"#"+active.id:["span","chapters","grade"].map(k=>{
      const a="data-ht-"+k;
      return active?.hasAttribute(a)?"["+a+'="'+active.getAttribute(a)+'"]':null;
    }).find(Boolean);
    const top=remember?dialog.scrollTop:restore?.y||0;
    const at=Number.isInteger(choice)?choice:stat.mark;
    text("dialog-title",names[page]);$("dialog-back").hidden=!stack.length;
    if(page==="book"){
      choice=choice??dayNumber(stage.start);
      set("page",book(stations,journal,stage,choice));
    }
    if(page==="free"){
      draft=choice??(remember?draft:settings(stage));
      choice=draft;set("page",free(stations,journal,draft));
    }
    if(page==="letters"||page==="letter"){
      set("page",page==="letters"?album(stations,journal.summary()):letter(stations,journal,choice));
      prints();
    }
    if(page==="help")set("page",help(stage,stat));
    if(page==="score")set("page",scoreGuide(stage,stat));
    if(page==="agenda")set("page",timeline(stage,stat,at));
    if(page==="details")set("page",details(stage,stage.rows[at],stat.run.steps[at]));
    if(page==="reset")set("page",`<div class="ht-scroll"><p>이번 교대의 배분만 지워요. 완주한 최고 기록과 다른 이야기의 진행도는 남아요.</p>
      <div class="ht-inline"><button data-ht-act="cancel">계속하기</button>
      <button class="ht-primary" data-ht-act="reset-now">${icon("reset")}처음부터 시작</button></div></div>`);
    current={page,choice};
    if(!dialog.open)dialog.showModal();
    let focus=$("close");
    if(remember&&selector)focus=body.querySelector(selector)??focus;
    else if(restore?.focus)focus=document.getElementById(restore.focus)??focus;
    focus.focus({preventScroll:true});
    dialog.scrollTop=top;
    if(!remember&&!restore&&page==="agenda"&&at>1){
      const node=$("hour-"+at);
      if(node)dialog.scrollTop=Math.max(0,node.offsetTop-dialog.clientHeight*.44);
    }
    if(!remember&&!restore&&page==="book"&&stage.number>4&&choice===dayNumber(stage.start)){
      const node=body.querySelector('[aria-current="true"]');
      if(node)dialog.scrollTop=Math.max(0,node.offsetTop-dialog.clientHeight*.48);
    }
  }
  function back(){
    if(!stack.length){close();return}
    const info=stack.pop();
    show(info.page,info.choice,true,info);
  }
  function search(){
    const {id,start}=draft;
    find({title:"자유 교대 지점 선택",current:id,view:{id,day:start>=24?"now":"prev",hour:start%24,metric:1},done:id=>{
      if(dialog.open&&current?.page==="free"){
        show("free",{...draft,id});
        $("find").focus({preventScroll:true});
      }
    }});
  }
  $("close").onclick=close;
  $("dialog-back").onclick=back;
  dialog.addEventListener("close",()=>{if(!dialog.open){stack.length=0;current=null}});
  dialog.addEventListener("click",e=>{
    if(e.target===dialog){
      const box=dialog.getBoundingClientRect();
      if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)close();
      return;
    }
    const node=e.target.closest("button");
    if(!node)return;
    const {htSpan,htChapters,htGrade,htDetail,htLetter}=node.dataset;
    if(htLetter)show("letter",+htLetter);
    else if(htSpan){
      const [start,count]=htSpan.split("-").map(Number);
      show("free",{...draft,start,count});
    }else if(htGrade&&grades.some(g=>g[0]===htGrade))show("free",{...draft,grade:htGrade});
    else if(htChapters)show("book",+htChapters);
    else if(htDetail!==undefined)show("details",+htDetail);
  });
  body.addEventListener("change",e=>{
    const k=e.target.dataset.htField;
    if(k)show("free",changePeriod(draft,k,+e.target.value));
  });
  return {close,show,back,search};
}
