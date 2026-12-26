import {models,hangarLink} from "../fleet.js";
import {profile} from "../flight/profiles.js";
import {liveries} from "../flight/liveries.js";
import {draw} from "../paint.js";
import {gameHash} from "./game.js";
import {chapterOf} from "./campaign.js";
import {icon,pad} from "./panel.js?v=9";

function paint(canvas,frame){
  const ctx=canvas.getContext("2d"),d=draw(ctx);
  const hue=[0,0,1,3,4][frame];
  d.at(150,77,1.31,-.09,()=>profile(d,{...liveries[hue],frame},.2,true));
}
export function prize(team){
  const element=document.createElement("section");
  element.id="t-reward";
  element.setAttribute("aria-label","비행대 기체 보상");
  document.getElementById("t-journey").before(element);
  let previous="";
  function drawPrize(board){
    const n=board.spec.number,frame=chapterOf(n)+1;
    const m=models[frame],claim=team.status(frame);
    const key=[n,board.day,claim.completed.join("-")].join("/");
    if(previous===key)return;
    previous=key;
    const markers=Array.from({length:6},(_,i)=>{
      const value=6*(frame-1)+i+1,done=claim.completed.includes(value);
      const text=done?"완료":"미완료";
      return '<a aria-label="작전 '+pad(value)+' '+text+'" title="작전 '+pad(value)+' '+text+'" href="'+gameHash(value,board.day)+'"'+
        (n===value?' aria-current="step"':'')+(done?' class="good"':'')+'>'+pad(value)+(done?icon("check"):"")+'</a>';
    });
    element.dataset.earned=claim.open;
    element.innerHTML='<a id="t-bay" href="'+hangarLink(frame)+'">'+
      '<canvas width="300" height="142" aria-hidden="true"></canvas><div>'+
      '<span>'+frame+'장 보상 · '+m.kind+'</span>'+
      '<b>'+m.name+' <small>'+(claim.open?"획득":claim.completed.length+' / 6')+'</small></b>'+
      '</div><strong>'+(claim.open?"격납고 열기":"미리 보기")+icon("right")+'</strong></a>'+
      '<div class="t-marks"><div>'+markers.join("")+'</div>'+
      '<span>'+(claim.open?"조종석에서 이 기체를 선택할 수 있어요.":"각 작전은 25일과 26일 중 하루만 성공하면 돼요.")+'</span></div>';
    paint(element.querySelector("canvas"),frame);
  }
  function announce(frame){
    const link=document.createElement("a"),name=models[frame].name;
    link.id="t-earned";link.href=hangarLink(frame);
    link.innerHTML='<canvas width="300" height="142" aria-hidden="true"></canvas><span>새 기체 획득 · '+name+'</span>'+icon("right");
    document.getElementById("t-outcome").before(link);
    paint(link.querySelector("canvas"),frame);
    return name;
  }
  return {drawPrize,announce};
}
