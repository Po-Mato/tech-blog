import {MARKETS,NAMES,readRoute,routeFor,codes,nameOf,fix,pct,sign,observations} from "./market.js";
import {newBook} from "./stats.js";
import {PAINTS} from "./car.js";
import {buildTrack,clamp} from "./track.js";
import {fmtTime} from "./engine.js";
import {racing} from "./race.js";
import {object} from "./lights.js";
import {makeAudio} from "./audio.js";
const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)];
const book=newBook();
let settings=readRoute(location.hash)||{market:0,code:"close",mode:"tour"};
let hideTimer;
function notify(text){
 $("notice").textContent=text;clearTimeout(hideTimer);
 hideTimer=setTimeout(()=>{$("notice").textContent=""},3000);
}
const audio=makeAudio(book,notify);
function showPaint(){
 const color=PAINTS[book.data.paint];
 $("swatch").style.backgroundColor=color.base;
 $("tune").title=color.name+" · 다음 색상";
 $("tune").setAttribute("aria-label","차량 색상 "+color.name+" 변경");
}
function press(attr,value){
 all("[data-"+attr+"]").forEach(el=>el.setAttribute("aria-pressed",String(el.dataset[attr]===String(value))));
}
function select(partial,update=false){
 settings={...settings,...partial};
 const track=buildTrack(settings);
 const {code,market,mode}=settings;
 $("course").value=code;
 press("market",market);press("mode",mode);
 const best=book.data.races[track.key];
 $("best").textContent=best?"최고 "+fmtTime(best.seconds):mode==="pro"?"빠른 속도 · 장애물 증가":"자동 가속 · 첫 도전 추천";
 $("distance").textContent=(track.length/1000).toFixed(2)+" km · "+(track.close?"7개 시점":track.data.rows.length+"거래일");
 $("start").title=track.title+" · "+(mode==="tour"?"일반":"프로")+" 출발";
 if(update||location.hash.startsWith("#race/"))history.replaceState(null,"",routeFor(settings));
}
const game=racing({book,audio,getSettings:()=>settings,select});
for(const [label,list] of [["대표 코스",codes.slice(0,2)],["분기",codes.slice(2,6)],["월별",codes.slice(6)]]){
 if(label==="대표 코스")$("course").replaceChildren();
 const group=document.createElement("optgroup");group.label=label;
 for(const c of list)group.append(new Option(nameOf(c)+(c==="year"?" 244일":c==="close"?" 12.30":""),c));
 $("course").append(group);
}
$("course").onchange=e=>select({code:e.target.value},true);
all("[data-market]").forEach(b=>b.onclick=()=>select({market:Number(b.dataset.market)},true));
all("[data-mode]").forEach(b=>b.onclick=()=>select({mode:b.dataset.mode},true));
$("tune").onclick=()=>{
 book.set("paint",(book.data.paint+1)%PAINTS.length);showPaint();notify("차량 색상 · "+PAINTS[book.data.paint].name);
};
$("start").onclick=game.launch;
window.addEventListener("hashchange",()=>{
 const route=readRoute(location.hash);
 if(game.isActive())game.exit();
 if(route)select(route);
});
$("copy").onclick=async()=>{
 const value=document.querySelector('link[rel=canonical]').href+routeFor(settings);
 try{
   await navigator.clipboard.writeText(value);
   notify("코스 링크를 복사했습니다.");
 }catch{
   $("url-box").value=value;$("url").showModal();$("url-box").select();
 }
};
all("[data-dismiss]").forEach(b=>b.onclick=()=>b.closest("dialog").close());
$("how").onclick=()=>{
 $("manual").showModal();$("manual").scrollTop=0;
 const ctx=$("demo").getContext("2d");
 ctx.clearRect(0,0,720,156);
 for(const [index,type] of ["gate","barrier","cone"].entries())object(ctx,132+index*225,118,130,type,0);
};
function rows(){
 const records=Object.entries(book.data.races);
 const tracks=new Set(records.map(([key])=>key.split("-").slice(0,2).join("-")));
 const sRank=new Set(records.filter(([,row])=>row.highest==="S").map(([key])=>key.split("-").slice(0,2).join("-")));
 $("storage").textContent=book.durable?"이 브라우저에만 저장됩니다. 기록을 누르면 같은 코스를 고릅니다.":"저장 공간을 사용할 수 없어 기록이 사라질 수 있습니다.";
 $("badges").innerHTML=`<p>완주 코스<b>${tracks.size}/36</b></p><p>S 등급<b>${sRank.size}/36</b></p><p>총 주행<b>${records.reduce((a,[,r])=>a+(Number.isSafeInteger(r.runs)?r.runs:1),0)}회</b></p>`;
 $("ghost").checked=book.data.ghost;
 $("list").replaceChildren();
 if(!records.length)$("list").textContent="아직 완주 기록이 없습니다.";
 for(const [key,r] of records){
   const [name,code,mode]=key.split("-");
   const b=document.createElement("button");b.type="button";
   const market=MARKETS.indexOf(name);
   b.innerHTML=`${NAMES[market]} · ${nameOf(code)} <small>${mode==="tour"?"일반":"프로"}</small><span>${fmtTime(r.seconds)}　<b>${r.grade}</b></span>`;
   b.onclick=()=>{$("scoreboard").close();select({market,code,mode},true);$("start").focus();$("start").scrollIntoView({block:"nearest"})};
   $("list").append(b);
 }
 $("clear").hidden=!records.length;
}
$("records").onclick=()=>{rows();$("scoreboard").showModal();$("scoreboard").scrollTop=0};
$("clear").onclick=()=>$("delete").showModal();
$("remove").onclick=()=>{book.reset();$("delete").close();rows();select(settings);$("ghost").focus()};
$("ghost").onchange=()=>book.set("ghost",$("ghost").checked);

// Data comparison — the chart, accessible table and course use the same observations.
let span="close",series,point=6;
const range=$("point");
function loadSpan(next){
 span=next;press("span",span);
 series=MARKETS.map((_,market)=>observations(span,market));
 $("ref").textContent=span==="close"?"전일 종가 대비":"전년 말 종가 대비";
 range.max=series[0].length-1;
 $("numbers").innerHTML=`<table><caption>${span==="close"?"12월 30일 시각별 지수 · 한국 시간":"2026년 월별 마지막 거래일 종가"} · 단위 포인트</caption>
 <thead><tr><th scope="col">${span==="close"?"시각":"월.일"}</th><th scope="col">코스피</th><th scope="col">코스닥</th><th scope="col">출처</th></tr></thead>
 <tbody>${series[0].map((v,i)=>`<tr><th scope="row">${v.tag}</th><td>${fix(v.value)}</td><td>${fix(series[1][i].value)}</td><td>${span==="close"?`<a href="${v.source[1]}" rel="noreferrer" target="_blank">${v.source[0]} ↗</a>`:'<a href="#method" data-source>일별 자료</a>'}</td></tr>`).join("")}</tbody></table>`;
 all("[data-source]").forEach(a=>a.onclick=()=>{$("method").open=true});
 setPoint(Number(range.max));
}
function setPoint(i){
 point=clamp(i,0,series[0].length-1);
 range.value=point;
 $("before").disabled=point===0;$("next").disabled=point===series[0].length-1;
 const item=series[0][point];
 range.setAttribute("aria-valuetext",item.tag);
 $("readout").innerHTML=`<h3>${item.tag}</h3><dl>${series.map((line,m)=>{
    const v=line[point],delta=pct(v.before,v.value);
    return `<dt>${NAMES[m]}</dt><dd>${fix(v.value)}<span class="${delta<0?"minus":"plus"}">${sign(delta)}</span></dd>`
 }).join("")}</dl><p>${span==="close"?item.note:item.tag.split(".")[0]+"월 마지막 거래일"}</p>`;
 $("try").textContent=span==="close"?"폐장일 코스 선택":(point+1)+"월 코스 선택";
 draw();
}
function draw(){
 const plot=$("graph"),w=plot.clientWidth,h=plot.clientHeight;
 if(!w||!h||!series)return;
 const margin=w>600?32:23;
 const space=(w-45-margin)/Number(range.max);
 const x=i=>45+space*i;
 const values=series.map(s=>s.map(d=>pct(d.before,d.value)));
 const ticks=span==="close"?[-2,-1,0,1,2,3]:[-40,0,40,80,120];
 const y=v=>14+(ticks.at(-1)-v)*(h-46)/(ticks.at(-1)-ticks[0]);
 let svg=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${span==="close"?"폐장일 7개 시점":"연간 12개월"} 등락률 그래프. 하단 슬라이더와 표에서 수치를 확인하세요."><g font-family="Mono,monospace" font-size="12" fill="#c7cbe2">`;
 for(const v of ticks)svg+=`<text x="0" y="${y(v)+4}">${v}%</text><path d="M39 ${y(v)}H${w-7}" stroke="${v===0?"#888db0":"#2f344d"}"/>`;
 for(const [i,row] of series[0].entries()){
  if(w<620&&i%2===1&&i!==Number(range.max))continue;
  if(w<620&&span==="year"&&i===10)continue;
  svg+=`<text x="${x(i)}" y="${h-6}" text-anchor="middle">${span==="close"?row.tag:i+1+"월"}</text>`;
 }
 svg+=`</g><path d="M${x(point)} 2V${h-26}" stroke="#ccd0e3" stroke-dasharray="3 5"/>`;
 values.forEach((series,m)=>{
   const color=m?"#4cf2de":"#ffd54c";
   svg+=`<polyline fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" points="${series.map((v,i)=>x(i)+","+y(v)).join(" ")}"/>`;
   series.forEach((v,i)=>{
     const r=point===i?6:3;
     svg+=`<rect x="${x(i)-r}" y="${y(v)-r}" width="${r*2}" height="${r*2}" fill="${color}" rx="${m?r:1}" stroke="#0e1025"/>`;
   });
 });
 plot.innerHTML=svg+"</svg>";
}
function scrub(e){
 const b=$("graph").getBoundingClientRect();
 const ratio=(e.clientX-b.x-45)/(b.width-45-(b.width>600?32:23));
 setPoint(Math.round(ratio*Number(range.max)));
}
$("graph").onpointerdown=e=>{$("graph").setPointerCapture(e.pointerId);scrub(e)};
$("graph").onpointermove=e=>{if($("graph").hasPointerCapture(e.pointerId))scrub(e)};
$("before").onclick=()=>setPoint(point-1);$("next").onclick=()=>setPoint(point+1);
range.oninput=()=>setPoint(Number(range.value));
$("try").onclick=()=>{
 select({code:series[0][point].code},true);
 $("pits").scrollIntoView({block:"center"});$("course").focus({preventScroll:true});
};
all("[data-span]").forEach(el=>el.onclick=()=>loadSpan(el.dataset.span));
new ResizeObserver(draw).observe($("graph"));
loadSpan("close");select(settings);showPaint();$("start").disabled=false;
