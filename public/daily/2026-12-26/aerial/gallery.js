import {journey,parseTrip,stories,two} from "./journey.js";
import {opened} from "./album.js";
import {labelFor} from "./exposure.js";
import {get,write,toggle,icon,ribbons} from "./panel.js";

export const dialogs=["gallery","places","contact","twin"];

export function gallery(stations,book,choose,lab,print,restore){
  let date=26,busy=false,generation=0;
  const modal=get("gallery"),queue=new Set(),seen=new Set();
  const visible=node=>{
    const rect=node.getBoundingClientRect(),panel=modal.getBoundingClientRect();
    return rect.bottom>=panel.top-100&&rect.top<panel.bottom+120;
  };
  function reset(){
    lab.cancel();queue.clear();seen.clear();generation++;
    write("proof-text","");
  }
  function refresh(){
    if(!modal.open||get("contact").open)return;
    for(const node of get("collection").querySelectorAll("section[data-proof]")){
      if(!visible(node))continue;
      const list=book.data.photos[node.dataset.proof];
      const plan=parseTrip("#aerial/"+node.dataset.proof,stations);
      let done=true;
      for(const image of node.querySelectorAll("img")){
        const item=list[+image.dataset.preview],src=item&&lab.peek(plan,item);
        if(src){if(!image.hasAttribute("src"))image.src=src}
        else done=false;
      }
      if(done)node.removeAttribute("data-proof");
      else if(!seen.has(node))queue.add(node);
    }
    if(!busy&&queue.size)void develop();
  }
  async function develop(){
    const id=generation;
    const live=()=>id===generation&&modal.open&&!get("contact").open;
    busy=true;
    try{
      for(const node of queue){
        queue.delete(node);
        if(!live())return;
        const ref=node.dataset.proof;
        if(!ref||!visible(node))continue;
        const plan=parseTrip("#aerial/"+ref,stations);
        const list=book.data.photos[ref];
        seen.add(node);
        await lab.photos(plan,list,live);
        if(!live())return;
        refresh();
      }
    }catch{
      if(live())write("proof-text","사진을 눌러 다시 열어 보세요.");
    }finally{
      busy=false;
      if(queue.size)refresh();
    }
  }
  modal.addEventListener("scroll",refresh,{passive:true});
  modal.addEventListener("close",()=>{if(!modal.open){reset();restore()}});
  get("contact").addEventListener("close",()=>{if(modal.open){reset();refresh()}});
  get("poster").onclick=()=>{
    reset();
    print(dayTrips[date],date);
  };
  const dayTrips={};
  for(const date of [25,26]){
    dayTrips[date]=stories.map((_,index)=>journey(stations,{index,day:date===25?"prev":"now"}));
  }
  function browse(current){
    const {photos}=book.data;
    get("choices").innerHTML=dayTrips[current.date].map((trip,i)=>{
      const n=photos[trip.tag]?.filter(Boolean).length??0;
      const currentAttr=trip.tag===current.tag?' aria-current="true"':"";
      return '<button data-trip="'+trip.tag+'"'+currentAttr+'>'+
        '<span class="x-order">'+two(i+1)+'</span>'+
        '<span><b>'+trip.name+'</b><span>'+trip.pair+' · '+trip.label+'</span></span>'+
        '<span class="x-size" data-full="'+(n===3)+'">'+n+' / 3</span>'+icon("right")+'</button>';
    }).join("")+'<a href="'+current.map+'">'+icon("relief")+' 입체 지형에서 직접 두 지점 선택하기</a>';
    get("places").showModal();
    const currentButton=get("choices").querySelector('[aria-current="true"]');
    if(currentButton)currentButton.scrollIntoView({block:"nearest",behavior:"instant"});
    else get("places").scrollTop=0;
  }
  function cell(trip){
    const photos=book.data.photos[trip.tag]||[];
    return '<section'+(photos.some(Boolean)?' data-proof="'+trip.tag+'"':"")+'><button data-trip="'+trip.tag+'">'+
      '<b>'+trip.pair+'</b><span>'+trip.label+'</span>'+icon("right")+'</button>'+
      '<div>'+[0,1,2].map(index=>{
        const name=labelFor({index}),item=photos[index];
        return '<button data-trip="'+trip.tag+'" data-shot="'+index+'">'+
          (item?'<img alt="" width="304" height="228" data-preview="'+index+'">':"")+'<span>'+name+'</span>'+
          (item?ribbons(item.grade,item.score):'<span class="x-empty">'+icon("camera")+' 찍기</span>')+'</button>';
      }).join("")+'</div></section>';
  }
  function show(next){
    reset();date=next;
    const {count,total,gold,finished,points}=opened(book.data,date);
    toggle("gallery-"+date,true);toggle("gallery-"+(51-date),false);
    const tags=book.data.recent.map(tag=>parseTrip("#aerial/"+tag,stations)).filter(p=>p?.date===date);
    const line=gold===total?"전 장면 금빛 완성":finished?"추천 구간 완주":"추천 구간";
    write("balance",line+" "+count+" / "+total+"장");
    get("collection").innerHTML='<p>'+points.toLocaleString("ko-KR")+'점 · 금 '+gold+'장</p>'+
      dayTrips[date].map(cell).join("")+(tags.length?'<h4>자유 구간</h4>'+tags.map(cell).join(""):"");
    get("poster").hidden=!count;
    get("gallery").scrollTop=0;
    refresh();
  }
  function open(current){
    show(current.date);get("gallery").showModal();refresh();
  }
  for(const date of [25,26])get("gallery-"+date).onclick=()=>show(date);
  for(const key of dialogs){
    const dialog=get(key);
    get("close-"+key).onclick=()=>dialog.close();
    dialog.addEventListener("click",e=>{
      if(e.target===dialog){
        const r=dialog.getBoundingClientRect();
        if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)dialog.close();
      }
      const data=e.target.closest("[data-trip]")?.dataset;
      if(!data)return;
      const trip=parseTrip("#aerial/"+data.trip,stations);
      if(!trip)return;
      const index=+(data.shot??0);
      const item=data.shot!=null?book.data.photos[trip.tag]?.[index]:null;
      dialog.close();choose(trip,index,item?.settings,item?"best":null);
    });
  }
  return {browse,open};
}
