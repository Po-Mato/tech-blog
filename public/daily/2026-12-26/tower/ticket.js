import {time,display,windName} from "../model.js";
import {visited} from "./planner.js";
import {icon,pad,sign} from "./panel.js";

export const el=name=>document.getElementById("t-"+name);
export const text=(k,value)=>el(k).textContent=value;
export const html=(k,value)=>el(k).innerHTML=value;
export const pressed=(k,v)=>el(k).setAttribute("aria-pressed",String(!!v));

export function buildFlags(board){
  const holder=el("nodes");
  holder.replaceChildren();
  board.nodes.forEach((s,i)=>{
    const button=document.createElement("button");
    button.dataset.stop=i;
    button.className="t-stop";
    button.innerHTML='<span class="t-tag"></span> <span class="t-plate"><b>'+s.name+'</b> <small></small></span><span id="t-info-'+i+'" hidden></span>';
    button.setAttribute("aria-describedby","t-info-"+i);
    holder.append(button);
  });
}
export function locate(frame){
  const nodes=el("nodes");
  nodes.style.setProperty("--dx",frame.dx-6+"px");
  nodes.style.setProperty("--dy",frame.dy-6+"px");
  nodes.style.setProperty("--size",frame.wide?"16px":frame.w<325?"12px":"14px");
  for(const p of frame.points){
    const button=nodes.children[p.index];
    if(!button)continue;
    button.style.left=p.x+"px";button.style.top=p.y+"px";
  }
}
export function flags(board,state,options,pick){
  for(const button of el("nodes").children){
    const i=Number(button.dataset.stop),current=state.at===i,selected=pick?.to===i;
    const menu=options.find(v=>v.to===i);
    const used=visited(state,i),scheduled=board.due[i]&&!used,deposit=board.refill===i&&!used;
    const tag=button.querySelector(".t-tag"),cost=button.querySelector("small");
    button.dataset.status=current?"here":selected?"chosen":used?"seen":menu?"option":"reserved";
    button.disabled=!menu;
    // A single tab stop lets players leave the map without changing a route.
    button.tabIndex=selected?0:-1;
    if(menu)button.setAttribute("aria-pressed",String(selected));else button.removeAttribute("aria-pressed");
    const fee=selected?pick.cost:menu?.cost;
    let label=board.nodes[i].name;
    tag.hidden=!scheduled&&!deposit;
    if(scheduled)label+=" · "+board.due[i]+"시 정시 교신";
    if(deposit)label+=" · 방한막 충전소";
    tag.innerHTML=(deposit?icon("shield")+" ":"")+(scheduled?pad(board.due[i])+"시":deposit?"충전":"");
    const marker=current?state.done?"복귀":"현재":used?"완료":!i?"기지":"예약";
    if(menu){
      cost.innerHTML=icon("flash")+fee;
      label+=" · 소모 "+fee;
      if(selected&&pick.enabled)label+=" · 방한막 사용";
    }else{
      cost.textContent=marker;
      label+=" · "+marker;
    }
    text("info-"+i,label);
  }
}
export function bar(board,state){
  const {spec,start,budget}=board,left=budget-state.spent;
  text("num","작전 "+pad(spec.number)+" / 24");
  text("name",spec.name);
  text("day",board.day==="now"?"26일":"25일");
  text("clock",time(start+state.step));
  text("found",Math.min(state.step,board.n-1)+" / "+(board.n-1));
  el("gauge").dataset.low=left<0?"over":left<=budget*.25?"low":"ok";
  el("gauge").setAttribute("role","img");
  el("gauge").setAttribute("aria-label","남은 에너지 "+left+" / "+budget);
  text("left",String(left).replace("-","−"));text("limit"," / "+budget);
  el("gauge").querySelector("i").style.width=Math.max(0,left/budget*100)+"%";
}
export function note(board,state,pick,hint,traveling){
  const message=el("message");
  const left=board.n-state.step-1;
  const name=board.nodes[pick.to].name;
  const keep=board.nodes[0].name;
  const due=board.reserved[state.step+1];
  let key="관제 지시",line="",type="base";
  const slot=board.due.findIndex(h=>h&&h>=board.start+state.step+1);
  const guide=el("correct");
  guide.hidden=true;
  if(traveling){key="비행 중";line=time(board.start+state.step+1)+" "+name+" 도착 예정"}
  else if(hint){
    key="한 수 힌트";type="hint";
    if(hint.remove){
      line="지금은 최소 "+hint.minimum+"이 필요해요. "+hint.remove+"수 되돌리면 한도 안에 들어와요.";
      guide.hidden=false;guide.textContent=hint.remove+"수 취소";
    }else{
      line=(pick.enabled?"방한막을 켜고 ":"")+name+" 방향을 추천해요. 남은 길을 잘 고르면 총 "+hint.total+"에 도착해요.";
    }
  }else if(state.spent>board.budget){
    key="한도 초과";line="힌트로 돌아갈 지점을 찾거나 끝까지 비용을 비교해 보세요.";type="warn";
  }else if(!left){
    key="마지막 구간";line=keep+" 기지로 돌아오세요. 귀환 비용도 포함돼요.";
  }else if(due){
    key="정시 교신";line=pad(board.due[due])+"시에는 "+name+"에 꼭 들러야 해요.";
  }else if(slot>0){
    const dueAt=board.due[slot],free=dueAt-board.start-state.step-1;
    key="교신 예약";line=board.nodes[slot].name+" "+pad(dueAt)+"시 교신 전 "+free+"곳을 먼저 들르세요.";
  }else if(!state.step&&board.spec.number===1){
    line="지도에서 대관령과 동두천을 한 번씩 고르고 서울로 돌아오세요.";
  }else if(!state.step&&board.spec.number===7){
    line="방한막 한 장으로 한 구간의 추위와 맞바람 비용을 막아 보세요.";
  }else if(board.refill>0&&!visited(state,board.refill)){
    key="방한막 충전";line=board.nodes[board.refill].name+"에 도착하면 방한막을 한 장까지 채워요.";
  }else if(left===1){
    key="마지막 교신";line=name+"에 들른 뒤 "+keep+" 기지로 복귀하세요.";
  }else{
    line="남은 "+left+"곳을 한 번씩 들른 뒤 "+keep+" 기지로 돌아오세요.";
  }
  text("label",key);text("notice",line);message.dataset.type=type;
}
export function ticket(board,state,pick,count,traveling){
  const {item:t,enabled,to,cost}=pick;
  const origin=board.nodes[state.at],target=board.nodes[to];
  text("from",origin.name);text("to",target.name);
  el("prev").disabled=el("next").disabled=count<2||traveling;
  text("arrive",time(board.start+state.step+1)+" 도착");
  text("temp",display(t.air,"°C"));text("wind",windName(t.dir)+" "+display(t.speed," m/s"));
  const heat=enabled?0:t.heat,wind=enabled?Math.min(t.gust,0):t.gust;
  const label=t.gust<0?"순풍":t.gust>0?"맞바람":"바람";
  const item=(name,n,kind)=>'<div data-calc="'+kind+'"><small>'+name+'</small><b>'+n+'</b></div>';
  html("sum",item("거리 "+t.km+" km",t.travel,"range")+item("추위",heat?sign(heat):"0",enabled?"covered":"heat")+
    item(label,sign(wind),wind<0?"good":enabled?"covered":"wind")+item("소모",icon("flash")+cost,"total"));
  const minimum=t.travel+heat+wind<1;
  const extra=minimum?"구간 최솟값 1":pick.refilled?"도착 시 방한막 1장":t.saving&&enabled?t.saving+" 절약":"";
  const delta=pick.remaining<0?Math.abs(pick.remaining)+" 초과":pick.remaining+" 남음";
  html("cost-line",'<span>'+extra+'</span><b>도착 후 '+delta+'</b>');
  el("cost-line").dataset.over=pick.remaining<0?"yes":"no";
  el("shield").hidden=!board.packs;
  pressed("shield",enabled);
  el("shield").disabled=!t.saving||state.packs===0||traveling;
  text("stock","방한막 "+state.packs+"장");
  text("save",!state.packs?"모두 사용":!t.saving?"절약 없음":enabled?"사용 취소":t.saving+" 절약하기");
  html("launch",traveling?"바로 도착 "+icon("after"):icon("plane")+(to?target.name+" 비행":target.name+" 복귀"));
}
