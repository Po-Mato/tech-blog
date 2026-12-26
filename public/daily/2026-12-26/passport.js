import {display,observation,time,windName} from "./model.js";
import {records} from "./archive.js";
import {available} from "./chill.js";
import {logbook} from "./flight/pilot.js?v=7";
import {routeHash} from "./flight/missions.js";
import {demoHash} from "./flight/demo.js";
import {patch} from "./patches.js";
import {mapArt} from "./passport-map.js";
import {itineraries,tour,catalogue,discover,journey,nextUnseen,valueAt,
  readPassport,passportHash,collected,flightRoute,stamped} from "./expedition.js";

const $=key=>document.getElementById("p-"+key);
const fill=(key,value)=>{$(key).textContent=value};
const number=x=>x.toLocaleString("ko-KR");
const digits=x=>String(x).padStart(2,"0");
const icon=key=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-'+key+'"/></svg>';
function badge(canvas,n,earned){
  const c=canvas.getContext("2d");
  const w=canvas.width;
  c.clearRect(0,0,w,w);
  patch(c,n,w/2,w/2,w,earned);
}
function icons(){
  for(const name of ["gallery","choices"]){
    $(name).innerHTML=itineraries.map((t,i)=>
      '<button data-trip="'+(i+1)+'"><canvas width="260" height="260" aria-hidden="true"></canvas>'+
      '<span><b>'+t.name+'</b><small>'+t.tag+'</small></span><em></em></button>').join("");
  }
}
export function passport({stations,projection,tease,remember}){
  const book=logbook(stations),stamps=book.data.stamps;
  const byId=id=>stations.find(s=>s.id===id);
  const count=s=>s.now.filter((_,h)=>stamped(stamps,s.id,h)).length;
  const chart=$("map");
  let item,next,totals,hit,neighbors,openNow=false;
  icons();
  const hash=()=>passportHash(item);
  const text=()=>byId(item.id).name+" · 12월 26일 "+time(item.hour)+" 한파 비행대 탐사 항로";
  function redraw(){
    if(!openNow||!chart.clientWidth)return;
    const w=chart.clientWidth,h=chart.clientHeight;
    const scale=Math.min(3,Math.max(devicePixelRatio,1.35));
    chart.width=Math.round(w*scale);chart.height=Math.round(h*scale);
    const c=chart.getContext("2d");
    c.scale(chart.width/w,chart.height/h);
    hit=mapArt(c,w,h,projection.points,item,stamps);
  }
  function drawBadges(){
    for(const el of document.querySelectorAll("#passport-page [data-trip]")){
      const n=+el.dataset.trip;
      const done=totals.at[n-1],earned=done===tour(n).stops.length;
      el.setAttribute("aria-pressed",n===item.trip);
      el.querySelector("em").innerHTML=earned?icon("checkmark")+" 획득":done+" / 4";
      el.classList.toggle("earned",earned);
      badge(el.querySelector("canvas"),n,earned);
    }
  }
  function rows(){
    const t=tour(item.trip);
    fill("trip",t?"항로 "+digits(item.trip)+"  /  "+t.tag:"자유 탐사  /  "+totals.places+"곳 획득");
    fill("route",t?t.name:"전국 순회");
    badge($("emblem"),item.trip,t?totals.at[item.trip-1]===4:totals.all);
    const stops=t?t.stops:nearby();
    fill("note",t?t.note:"이 지점에서 가까운 관측소 세 곳을 함께 표시했어요. 원하는 곳과 시각을 골라 보세요.");
    $("list").innerHTML=stops.map(([id,h])=>{
      const s=byId(id),here=id===item.id;
      const [metric,value]=valueAt(s,h,t?.metric||"feel",records);
      const done=!!stamps[id],word=done?"도장 획득":"미탐사";
      return '<button data-stop="'+id+'" data-hour="'+h+'" aria-pressed="'+(here&&item.hour===h)+'"'+(here?' class="is-here"':'')+'>'+
        '<span class="p-dot '+(done?'got':'')+'" role="img" aria-label="'+word+'">'+(done?icon("checkmark"):"")+'</span>'+
        '<b>'+s.name+'</b><time>'+time(h)+'</time><span>'+metric+'</span><strong>'+value+'</strong></button>';
    }).join("");
  }
  function nearby(){
    const s=byId(item.id),cos=Math.cos(s.lat*Math.PI/180);
    const d=p=>Math.hypot(s.lat-p.lat,(s.lon-p.lon)*cos);
    return [...stations].sort((a,b)=>d(a)-d(b)).slice(0,4).map(p=>[p.id,discover(p,item.hour).hour]);
  }
  function ticket(){
    const {id,hour}=item,s=byId(id),route=flightRoute(item);
    const [air,feel,speed,dir]=s.now[hour],flown=stamped(stamps,id,hour);
    const source=observation("now",hour);
    fill("city",s.name);fill("id","12월 26일  ·  "+(route.index<0?"자유 비행":"임무 "+digits(route.index+1)));
    fill("weather",display(air,"°C")+"  ·  체감 "+display(feel,"°C")+"  ·  "+windName(dir)+" "+display(speed,"m/s"));
    $("hour").innerHTML=s.now.map((row,h)=>{
      const mark=!available(row)?" · 결측":stamped(stamps,id,h)?" · 성공":"";
      return '<option value="'+h+'"'+(!available(row)?' disabled':'')+'>'+time(h)+mark+'</option>';
    }).join("");
    $("hour").value=hour;
    $("cleared").classList.toggle("done",!!stamps[id]);
    $("cleared").innerHTML=stamps[id]?icon("checkmark")+" "+(flown?"이 시각 성공":"도장 획득")+" · "+count(s)+"/"+s.now.filter(available).length:"아직 도장이 없어요";
    $("fly").href=routeHash(route);
    $("fly").querySelector("span").textContent=s.name+" 비행 준비";
    $("demo").href=demoHash(route);
    $("replay").href="#replay/"+id+"/26/"+hour+"/1/50";
    $("source").href=source;
    document.getElementById("station-link").href=source;
    $("next").hidden=!next;
    if(next)$("next").querySelector("span").textContent="다음 · "+byId(next.id).name;
    chart.setAttribute("aria-label","전국 탐사 지도 · "+s.name+" 선택. "+(tour(item.trip)?.stops.map(([code])=>byId(code).name).join(", ")||"자유 탐사")+". 97곳 찾기에서 지점을 바꿀 수 있습니다.");
  }
  function render(){
    $("storage").hidden=book.stored();
    totals=collected(stamps,stations);
    for(const k of ["places","patches","hours"])fill(k,number(totals[k]));
    fill("award",totals.slots===totals.hours?"모든 지점, 모든 시각에 성공했어요. 완성한 탐사 카드를 저장해 보세요.":totals.all?"전국 97곳 탐사 완료! 각 지점에서 다른 시각의 날씨도 만나 보세요.":totals.patches===6?"여섯 휘장을 모두 모았어요. 나머지 "+(stations.length-totals.places)+"곳을 탐사해 보세요.":"한 항로의 네 지점에서 도장을 모으면 휘장이 열려요.");
    next=nextUnseen(stations,stamps,item);
    rows();ticket();drawBadges();redraw();
  }
  function select(target){
    item=target;render();remember();fill("status",text()+" · "+$("weather").textContent);
  }
  function choose(el){
    if(!el)return;
    $("itineraries").close();
    select(journey(stations,stamps,+el.dataset.trip));
    $("switch").focus({preventScroll:true});
    $("brief").scrollIntoView({block:"start",behavior:"instant"});
  }
  function search(){
    const source=neighbors?neighbors.map(byId):stations;
    const shown=catalogue(source,stamps,$("query").value,$("filter").value);
    fill("count",shown.length+"곳");
    $("results").innerHTML=shown.length?shown.map(s=>{
      const done=!!stamps[s.id];
      return '<button data-pick="'+s.id+'"'+(s.id===item.id?' aria-current="true"':'')+'>'+
        '<span class="p-dot '+(done?'got':'')+'" role="img" aria-label="'+(done?'도장 획득':'미탐사')+'">'+(done?icon("checkmark"):"")+'</span>'+
        '<b>'+s.name+'</b><small>'+s.id+'</small><strong>'+count(s)+' / '+s.now.filter(available).length+'</strong>'+icon("right")+'</button>';
    }).join(""):'<p class="hint">조건에 맞는 지점이 없어요. 이름이나 필터를 바꿔 보세요.</p>';
    $("results").scrollTop=0;
  }
  function openDirectory(ids=null){
    neighbors=ids;
    fill("directory-title",ids?"가까운 지점 선택":"탐사 지점 찾기");
    $("query").value="";$("filter").value="all";
    search();$("directory").showModal();$("directory").scrollTop=0;
    if(ids)$("results").querySelector("button")?.focus();else $("query").focus();
  }
  $("find").onclick=()=>openDirectory();
  $("query").oninput=()=>{
    neighbors=null;fill("directory-title","탐사 지점 찾기");search();
  };
  $("query").onkeydown=e=>{
    if(e.isComposing)return;
    if(e.key==="Enter"){e.preventDefault();$("results").querySelector("button")?.click()}
    if(e.key==="ArrowDown"){e.preventDefault();$("results").querySelector("button")?.focus()}
  };
  $("filter").onchange=search;
  $("results").onclick=e=>{
    const button=e.target.closest("button[data-pick]");
    if(!button)return;
    $("directory").close();
    select(discover(byId(+button.dataset.pick)));
    $("find").focus({preventScroll:true});
  };
  chart.onclick=e=>{
    const rect=chart.getBoundingClientRect();
    const ids=hit?.(e.clientX-rect.x,e.clientY-rect.y);
    if(!ids?.length)return;
    if(ids.length===1)select(discover(byId(ids[0])));
    else openDirectory(ids);
  };
  $("next").onclick=()=>{if(next)select(next)};
  $("switch").onclick=()=>{
    $("itineraries").showModal();$("itineraries").scrollTop=0;
    $("choices").querySelector('[aria-pressed="true"]')?.focus();
  };
  for(const id of ["gallery","choices"])$(id).onclick=e=>choose(e.target.closest("button[data-trip]"));
  $("list").onclick=e=>{
    const button=e.target.closest("[data-stop]");
    if(!button)return;
    const target=discover(byId(+button.dataset.stop),+button.dataset.hour);
    const compact=window.matchMedia("(max-width: 900px)").matches;
    select(target);
    if(compact){
      $("hour").focus({preventScroll:true});
      $("brief").scrollIntoView({block:"start",behavior:"instant"});
    }else $("list").querySelector('[data-stop="'+item.id+'"]')?.focus({preventScroll:true});
  };
  $("hour").onchange=()=>{
    const h=+$("hour").value;
    if(available(byId(item.id).now[h]))select({...item,hour:h});
  };
  $("save").onclick=async()=>{
    const target=item,snapshot={...stamps};
    $("save").disabled=true;
    try{
      const [{savePassport}]=await Promise.all([import("./passport-card.js"),document.fonts.ready]);
      if(!openNow||item!==target)return;
      await savePassport(projection.points,byId(item.id),item,snapshot);
      if(openNow)tease("탐사 카드 저장을 요청했어요.");
    }catch{if(openNow)tease("카드를 저장하지 못했어요. 다시 시도해 주세요.")}
    finally{$("save").disabled=false}
  };
  const ro=new ResizeObserver(redraw);
  function refresh(){
    if(openNow&&book.refresh()){
      render();
      if($("directory").open)search();
    }
  }
  return {
    hash,text,
    open(raw){
      book.refresh();openNow=true;item=readPassport(raw,stations,stamps);
      render();ro.observe(chart);
      const target=/^#passport\/(\d{2,3})\/(\d{1,2})(?:\/[0-6])?$/.exec(raw);
      if(target&&+target[1]===item.id&&+target[2]<24&&+target[2]!==item.hour){
        tease(byId(item.id).name+" "+(+target[2])+"시 관측이 없어 "+item.hour+"시 기록을 열었어요.");
      }
      if(raw!==hash())remember();
      document.fonts.ready.then(redraw);
      window.addEventListener("storage",refresh);
      window.addEventListener("pageshow",refresh);
    },
    close(){
      openNow=false;ro.disconnect();
      window.removeEventListener("storage",refresh);
      window.removeEventListener("pageshow",refresh);
    }
  };
}
