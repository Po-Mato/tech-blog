import {icon} from "./panel.js";
import {deg} from "./weather.js";
import {checkTicket,quiz} from "./ride.js";
import {time,observation} from "../model.js";

const $=name=>document.getElementById("b-"+name);
export const routeNames=questions=>questions.map((q,i)=>
  '<button data-b-stop="'+(i+1)+'" aria-label="'+String(i+1).padStart(2,"0")+' '+q.name+'"><b>'+String(i+1).padStart(2,"0")+'</b> <small>'+q.name+'</small></button>').join("");
function board(q,results,answer){
  const solved=answer===q.right;
  const n=q.stop;
  const finished=results.complete,missing=results.ahead;
  const next=n===6?missing:n+1;
  const title='<h3 id="b-question">'+q.title+'</h3>';
  const when='<div class="b-arrival">'+q.name+' · '+q.when+' <span>체감 '+deg(q.p.feel)+'</span></div>';
  if(answer==null){
    const buttons=q.choices.map((choice,i)=>'<button data-b-option="'+i+'"><b>'+(i?"B":"A")+'</b>'+choice+'</button>').join("");
    const clues=[
      "백령도는 "+deg(q.p.air)+"에 "+q.p.wind+", 서울은 "+deg(q.q.air)+"에 "+q.q.wind+"였어요.",
      "두 날의 체감온도만 비교하세요. 두 값이 모두 영하라면 절댓값의 차이를 구해요.",
      "서울은 기온이 겨우 "+deg(q.q.air-q.p.air)+" 높았고 바람은 태백의 약 두 배였어요.",
      "부산의 기온은 전날 같은 시각 "+deg(q.previousAir)+"였고, 하루 사이 "+deg(q.previousAir-q.q.air)+" 내려갔어요.",
      "서귀포는 고산보다 기온이 "+deg(q.q.air-q.p.air)+" 높았어요. 바람은 "+q.q.wind+"였어요.",
      "북강릉의 기온과 체감온도는 둘 다 "+deg(q.p.feel)+"였어요. 파란 체감온도끼리 비교해요."
    ];
    const hint='<details class="b-clue"><summary>'+icon("eye")+'단서 보기</summary><p>'+clues[n-1]+'</p></details>';
    return when+title+'<p>'+q.prompt+'</p>'+hint+'<div class="b-answers" role="group" aria-label="답 선택">'+buttons+'</div>';
  }
  const mark=solved?"정답이에요":"다시 볼까요?";
  const caption='<div class="b-answer" data-solved="'+solved+'">'+(solved?icon("checkmark"):icon("info"))+mark+'</div>';
  const result='<h3 id="b-question">'+q.choices[q.right]+'</h3>';
  const go='<button class="b-main" id="b-continue" data-b-stop="'+(finished?0:next)+'">'+(finished?"승차권 확인":next+"번 정거장으로")+icon("right")+'</button>';
  return when+caption+result+'<p>'+q.why+'</p>'+go+'<a class="b-link" href="'+q.href+'">'+q.action+icon("right")+'</a>';
}
function punched(questions,score){
  const rows=questions.map((q,i)=>{
    const ok=score.results[i];
    const arrival=(ok?"정답":"다시 보기")+" · "+time(q.hour);
    return '<button data-b-stop="'+q.stop+'" data-ok="'+ok+'"><span>'+arrival+
      '</span><b>'+q.name+'</b><small>'+q.choices[q.right]+'</small></button>';
  }).join("");
  return '<div class="b-arrival">12월 26일 · 완주 승차권</div><h3>여섯 정거장 도착</h3>'+
    '<p>처음에 맞힌 답 <strong>'+score.correct+' / 6</strong> · 정거장을 눌러 풀이를 다시 볼 수 있어요.</p>'+
    '<div class="b-ticket">'+rows+'</div>'+
    '<button class="b-main" id="b-stub">'+icon("save")+'승차권 저장</button>'+
    '<button class="b-link" id="b-repeat">'+icon("reset")+'처음부터 다시 타기</button>';
}
export function evidence(q){
  const row=(label,s)=>'<tr><th scope="row">'+label+'</th><td>'+deg(s.air)+'</td><td>'+deg(s.feel)+'</td><td>'+s.wind+'</td></tr>';
  const source=s=>'<a href="'+observation(s.day,s.hour)+'" target="_blank" rel="noreferrer">'+
    (s.day==="now"?"26일":"25일")+' 기상청 관측표 '+icon("arrow")+'</a>';
  return '<section class="b-log b-compare"><div class="b-bar"><h3>'+q.title+'</h3><p>'+q.prompt+'</p></div>'+
    '<table><caption class="sr">'+q.when+' 기록 비교</caption><thead><tr><th scope="col">'+(q.stop===2?"날짜":"지점")+'</th><th scope="col">기온</th><th scope="col">체감온도</th><th scope="col">바람</th></tr></thead>'+
    '<tbody>'+row(q.first,q.p)+row(q.second,q.q)+'</tbody></table>'+
    '<div class="b-proof">'+(q.stop===2?source(q.q):"")+source(q.p)+'</div></section>';
}
export function conductor(stations){
  const questions=Array.from({length:6},(_,i)=>quiz(stations,i+1));
  let answers=[],end=false;
  const ticket=()=>checkTicket(questions,answers);
  const result=()=>({questions,answers:answers.slice(),ticket:ticket()});
  const rail=$("stops"),seat=$("seat");
  rail.innerHTML=routeNames(questions);
  function draw(n,focus){
    const q=questions[n-1],status=ticket(),answer=answers[n-1];
    $("count").textContent=end?"한파 열차":"정거장 "+n+" / 6";
    [...rail.children].forEach((btn,i)=>{
      if(!end&&i===n-1)btn.setAttribute("aria-current","step");
      else btn.removeAttribute("aria-current");
      btn.dataset.done=String(status.results[i]??"");
      let label=String(i+1).padStart(2,"0")+" "+questions[i].name;
      if(status.results[i]!=null)label+=status.results[i]?" · 정답":" · 풀이 확인";
      btn.setAttribute("aria-label",label);
    });
    rail.hidden=end;
    seat.innerHTML=end?punched(questions,status):board(q,status,answer);
    if(focus)seat.focus({preventScroll:true});
    return end?"":answer!=null?evidence(q):"";
  }
  function respond(n,i){
    if(n&&answers[n-1]==null)answers[n-1]=i;
  }
  return {draw,respond,result,ticket,
    get end(){return end},
    upcoming(){return ticket().ahead||6},
    summary(){if(ticket().complete)end=true},
    continue(){end=false},
    restart(){answers=[];end=false}};
}
