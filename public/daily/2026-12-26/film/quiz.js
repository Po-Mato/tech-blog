import {chapters} from "./book.js";
import {canAnswer,cue,empty,questions,tally} from "./questions.js";
import {el,two,icon} from "./frame.js";

const answerLabel=(a,i)=>a===null?"미응답":questions[i].right===a?"정답":"오답";
const mark=(a,i)=>a===null?"":icon(questions[i].right===a?"checkmark":"reset");
export function quiz({index,play,pause,reset,toTicket,active}){
  const root=el("prompt");
  root.innerHTML=`<dialog id="cf-popup" aria-labelledby="cf-ask" aria-describedby="cf-why">
    <div id="cf-paper">
      <div class="cf-row">
        <span id="cf-question-num"></span>
        <button id="cf-dismiss" aria-label="퀴즈 닫기">${icon("close")}</button>
      </div>
      <h3 id="cf-ask"></h3>
      <div id="cf-answers"></div>
      <div id="cf-why" role="status"></div>
      <div class="cf-row cf-foots">
        <button id="cf-off">퀴즈 끄기</button>
        <button id="cf-resume"></button>
      </div>
    </div>
  </dialog>`;
  const dialog=el("popup");
  let answers=empty(),skipped=-1,enabled=false,showing=-1,restore=false,over=false;
  const refresh=()=>{
    const {seen,total,done,correct}=tally(answers);
    const at=index();
    el("mode").setAttribute("aria-pressed",String(enabled));
    el("track").hidden=!enabled;
    el("points").hidden=!seen;
    el("points").textContent=seen+" / "+total;
    const hint=over&&!done?"답하지 않은 장면이 있어요":
      !seen?"결과가 나오기 전에 멈춰요":done?"여섯 문제 중 "+correct.length+"개 정답":seen+"문제 참여 · "+correct.length+"개 정답";
    el("hint").textContent=hint;
    el("again").hidden=!seen;
    el("pick").textContent=done&&over?"기념표 보기":over?"남은 문제":answers[at]===null?"이 장면 퀴즈":"풀이 보기";
    document.querySelectorAll("#cf-cuts [data-cut]").forEach((btn,i)=>{
      const target=btn.querySelector("i"),value=enabled?answers[i]:null;
      const item=value===null?"":answerLabel(value,i);
      target.innerHTML=mark(value,i);target.dataset.answer=item;
      btn.querySelector("em").textContent="장면 선택"+(item?" · "+item:"");
    });
    el("punches").innerHTML=answers.map((n,i)=>'<span data-choice="'+answerLabel(n,i)+'">'+mark(n,i)+'</span>').join("");
  };
  const setEnabled=value=>{
    enabled=value;skipped=-1;refresh();
    el("speech").textContent=value?"퀴즈 상영을 켰어요. 각 장면에서 한 번씩 멈춰요.":"이어서 볼 때 퀴즈로 멈추지 않아요.";
  };
  function answer(pick){
    const q=questions[showing];
    if(!q||!canAnswer(showing,pick)||answers[showing]!==null)return;
    answers[showing]=pick;
    refresh();fill(q);
    el("resume").focus();
  }
  function fill(q){
    const value=answers[q.index],chosen=value!==null,ok=value===q.right;
    el("question-num").textContent="퀴즈 "+two(q.index+1)+" / 06   ·   "+chapters[q.index].place;
    el("ask").textContent=q.ask;
    el("answers").innerHTML=q.choices.map((c,n)=>{
      const hit=n===q.right;
      const state=!chosen?"open":hit?"correct":n===value?"missed":"plain";
      const tag=!chosen?two(n+1):hit?icon("checkmark"):state==="missed"?icon("close"):two(n+1);
      const mark=(chosen&&n===value?" 내 선택":"")+(chosen&&hit?" 정답":"");
      return `<button data-answer="${n}" data-mark="${state}" ${chosen?"disabled":""}>
        <span>${tag}</span> ${c}${mark?'<em class="sr">'+mark+'</em>':""}</button>`;
    }).join("");
    el("why").innerHTML=chosen?"<b>"+(ok?"맞혔어요":"정답은 "+q.choices[q.right])+"</b> "+q.why:"";
    el("resume").innerHTML=(!chosen&&restore?"건너뛰기":restore?"이어서 보기":"장면으로 돌아가기")+icon("right");
  }
  function ask(i,auto=false){
    if(dialog.open||!active()||!questions[i])return false;
    showing=i;
    restore=auto;
    pause();fill(questions[i]);dialog.showModal();dialog.scrollTop=0;
    const target=el("answers").querySelector("button:enabled")||el("resume");
    target.focus({preventScroll:true});return true;
  }
  function dismiss(again){
    if(!dialog.open)return;
    skipped=showing;
    dialog.close();showing=-1;
    if(again&&restore&&active())play();
  }
  function poll(t){
    if(!enabled||dialog.open||document.querySelector("dialog[open]"))return false;
    const q=cue(t,answers);
    if(!q||q.index===skipped)return false;
    return ask(q.index,true);
  }
  el("answers").onclick=e=>{
    const target=e.target.closest("[data-answer]");
    if(target)answer(Number(target.dataset.answer));
  };
  el("mode").onclick=()=>{
    setEnabled(!enabled);
    if(enabled&&over){
      if(tally(answers).done)toTicket();
      else reset(0);
    }
  };
  el("pick").onclick=()=>{
    const {done,remaining}=tally(answers);
    if(done&&over)return toTicket();
    if(over&&remaining.length)reset(remaining[0]);
    ask(index());
  };
  el("again").onclick=()=>{
    answers=empty();setEnabled(true);reset(0);
  };
  el("off").onclick=()=>{setEnabled(false);dismiss(true)};
  el("resume").onclick=()=>dismiss(true);
  el("dismiss").onclick=()=>dismiss(false);
  dialog.addEventListener("cancel",e=>{e.preventDefault();dismiss(false)});
  const step=()=>{over=false;skipped=-1;refresh()};
  const ended=()=>{over=true;refresh()};
  const close=()=>{dismiss(false);skipped=-1};
  return {close,step,poll,ended,info:()=>({answers:answers.slice(),enabled})};
}
