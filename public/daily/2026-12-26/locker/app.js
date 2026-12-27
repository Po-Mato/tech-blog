import {shelves,keys} from "./ledger.js";
import {temporary} from "./restore.js";
import {atlas,section,link} from "./atlas.js";
import {template,covers,entries,ratio} from "./panel.js";
import {render} from "./night.js";
import {patch} from "../patches.js";
import {transfer} from "./transfer-panel.js";

const $=name=>document.getElementById("z-"+name);
const fill=(name,value)=>$(name).textContent=value;
const put=(name,value)=>$(name).innerHTML=value;
const pressed=(button,active)=>button.setAttribute("aria-pressed",String(active));
const locate=(key)=>key&&document.getElementById(key);
export function locker({stations,remember,tease}){
  const root=$("app"),shelf=shelves(stations);
  let active=false,view=section("#locker"),data,remaining=false;
  root.innerHTML=template();
  const files=transfer(shelf,refresh);
  $("transfer").onclick=$("backup").onclick=files.open;
  const hash=()=>link(view);
  function game(announce=false){
    const {game,day}=view;
    const table=entries(data,view,remaining);
    remaining=table.show;
    root.dataset.game=game;
    root.dataset.day=day;
    root.style.setProperty("--tone",table.hue);
    for(const tab of root.querySelectorAll("[data-z-game]"))pressed(tab,tab.dataset.zGame===game);
    $("date").hidden=game==="flight";
    for(const d of [25,26])pressed($(String(d)),d===day);
    put("heading",table.heading);
    put("next",table.next);
    $("next").href=table.href;
    $("remaining").disabled=table.complete;
    pressed($("remaining"),remaining);
    $("remaining").querySelector("span").textContent=table.complete?"모두 완료":"남은 미션만";
    put("rows",table.rows);
    fill("explain",table.description);
    if(announce)fill("live",table.summary+(remaining?" · 남은 미션만":" · 전부 보기"));
    remember();
  }
  function refresh(){
    const focus=root.contains(document.activeElement)?document.activeElement.id:null;
    data=atlas(stations,shelf.read());
    const {count,total}=data;
    root.dataset.count=count;
    root.dataset.gold=data.gold;
    root.dataset.stamps=data.stamps.places;
    $("warning").hidden=!temporary(shelf);
    fill("save-tip",temporary(shelf)?"이 탭을 닫기 전에 기록 파일을 저장하세요.":"이 브라우저에 저장돼요. 파일을 옮겨야 다른 기기에서도 이어 할 수 있어요.");
    const content=covers(data);
    for(const name of ["games","patches","totals","stars","rewards"])put(name,content[name]);
    $("passport").href=data.passport;
    put("finished",ratio(count,total));
    fill("caption",count===total?data.gold===total?"모든 별이 금빛이에요!":"네 별자리를 완성했어요!":"미션 하나를 마치면 별 하나가 빛나요.");
    $("sky").setAttribute("aria-label","눈 덮인 천문대 위에 뜬 네 별자리. 별 "+total+"개 중 "+count+"개가 빛나요.");
    render($("sky"),data);
    const discs=$("patches").querySelectorAll("canvas");
    discs.forEach((el,i)=>patch(el.getContext("2d"),i+1,115,115,230,data.tours[i].count===4));
    game();
    if(focus&&document.activeElement.id!==focus)locate(focus)?.focus({preventScroll:true});
    return data;
  }
  function choose(key,sky){
    const group=data.sections.find(p=>p.key===key);
    if(key!==view.game){
      view=section(group.href);
      game(true);
    }
    if(sky){
      $(key).focus({preventScroll:true});
      $("room").scrollIntoView({block:"start",behavior:"instant"});
    }
  }
  root.addEventListener("click",ev=>{
    const b=ev.target.closest("button");
    if(!b)return;
    const {zGame,zSky,zDay}=b.dataset;
    if(zGame||zSky)choose(zGame||zSky,!!zSky);
    else if(zDay){view.day=+zDay;game(true)}
  });
  $("remaining").onclick=()=>{remaining=!remaining;game(true)};
  $("card").onclick=async()=>{
    if($("card").disabled)return;
    $("card").disabled=true;
    try{
      const {print}=await import("./poster.js");
      if(!active)return;
      await print(data);
      if(active)tease("포스터를 만들었어요. 기록을 옮기려면 JSON 파일을 저장하세요.");
    }catch{if(active)tease("포스터를 만들지 못했어요. 다시 시도해 주세요.")}
    finally{$("card").disabled=false}
  };
  const watch=new Set(Object.values(keys));
  window.addEventListener("storage",e=>{
    if(!active||e.key&&!watch.has(e.key))return;
    refresh();
    fill("live","다른 탭의 기록을 반영했어요.");
  });
  window.addEventListener("pageshow",e=>{if(e.persisted&&active)refresh()});
  return {
    hash,
    text:()=>"12월 26일 한파 지도 · 네 가지 게임을 마치고 별자리를 채워 보세요.",
    open(raw){
      view=section(raw);
      active=true;remaining=false;
      refresh();
      root.dataset.ready="yes";
    },
    close(){active=false;files.stop()}
  };
}
