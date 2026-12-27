import {filmName,chapters,link,decode,length} from "./book.js";
import {el,layout} from "./frame.js";
import {player} from "./player.js";
import {detail,locationData,script} from "./details.js?v=17";
import {quiz} from "./quiz.js";

export function film({stations,find,remember,tease}){
  const root=el("app");
  root.addEventListener("error",event=>{
    const target=event.target;
    if(target instanceof HTMLImageElement&&!target.hasAttribute("data-unavailable")){
      target.setAttribute("data-unavailable","");
      // Keep the title and selection controls visible when a still is missing.
      target.src="art/mark.svg";
    }
  },true);
  root.innerHTML=layout();
  let active=false,index=0,place=0,previous=null;
  const hash=()=>link(index,place);
  const text=()=>filmName+" · "+chapters[index].title+(place?" · "+stations.find(s=>s.id===place).name:"");
  const changes=()=>locationData(chapters[index],place,stations);
  const audience=quiz({index:()=>index,active:()=>active,play:()=>theatre.play(false),
    pause:()=>theatre.pause(),reset:n=>{theatre.pause();theatre.select(n,true);audience.step()},toTicket:ticket});
  const theatre=player({changed:change,question:audience.poll,finish:audience.ended,read:readAll,mounted:()=>active});
  const tiles=[...el("cuts").children];
  function change(i){
    index=i;el("num").textContent=(index+1)+" / "+tiles.length;
    for(const [n,tile] of tiles.entries()){
      if(n===i)tile.setAttribute("aria-current","step");
      else tile.removeAttribute("aria-current");
    }
    detail(chapters[i]);changes();
    audience.step();
    if(active)remember();
  }
  function chapter(n){
    theatre.pause();theatre.select(n,true);
    el("play").focus({preventScroll:true});
  }
  function readAll(){
    theatre.pause();script(chapters[index],chapter);
  }
  async function ticket(){
    theatre.pause();
    try{
      const {show}=await import("./ticket.js");
      if(active&&!document.querySelector("dialog[open]"))show({index,place,stations,...audience.info(),chapter});
    }catch{tease("기념표를 열지 못했어요. 잠시 후 다시 눌러 주세요.")}
  }
  function pin(id){
    if(!active)return;
    place=id;changes();remember();
    el("speech").textContent=el("place").textContent+" 관측값을 표시합니다.";
  }
  el("cuts").onclick=e=>{
    const target=e.target.closest("[data-cut]");
    if(!target)return;
    const n=Number(target.dataset.cut);
    theatre.select(n,true);audience.step();
  };
  el("read").onclick=el("script").onclick=readAll;
  el("pin").onclick=()=>{
    theatre.pause();
    const ch=chapters[index];
    find({title:"같은 시각 다른 지점",view:{hour:ch.hour,day:"now",metric:0},current:place||ch.id,done:pin});
  };
  el("reset").onclick=()=>{pin(0);el("pin").focus({preventScroll:true})};
  el("about").onclick=()=>document.querySelector(".mast [data-about]").click();
  el("ticket").onclick=ticket;
  for(const id of ["sources","link","enter","data","programme"])el(id).addEventListener("click",e=>{
    if(e.target.closest("a"))theatre.pause();
  });
  function open(ref){
    const next=decode(ref,stations);
    theatre.pause();
    index=next.index;place=next.place;active=true;
    const at=previous?.ref===ref&&!next.invalid&&previous.time<length?previous.time:chapters[index].start;
    previous=null;
    change(index);theatre.show(at);
    if(next.invalid)tease("이 장면을 찾을 수 없어 첫 장면을 열었어요.");
  }
  function close(){
    previous={ref:hash(),time:theatre.at()};
    active=false;audience.close();theatre.close();
    for(const id of ["pages","pass"])if(el(id).open)el(id).close();
  }
  return {open,close,hash,text,pause:theatre.pause};
}
