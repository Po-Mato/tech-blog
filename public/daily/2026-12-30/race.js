import {start,tick,steer,ghostAt,fmtTime,TICK,result} from "./engine.js";
import {buildTrack,splits} from "./track.js";
import {MARKETS,NAMES,nameOf,fix,sign,pct} from "./market.js";
import {makeRenderer} from "./render.js";
import {controls} from "./controls.js";
import {ticket,savePng} from "./ticket.js";

const $=id=>document.getElementById(id);
const set=(id,v)=>{const n=$(id);if(n.textContent!==String(v))n.textContent=v};
export function racing({book,audio,getSettings,select}){
 const panel=$("play"),menu=$("menu"),light=$("count"),info=$("pausing"),finish=$("finish");
 const distance=document.querySelector(".meter"),measure=distance.firstElementChild,tank=document.querySelector(".tank i");
 const lanes=[...$("lanes").children];
 const paint=makeRenderer($("game")),reduce=matchMedia("(prefers-reduced-motion:reduce)");
 let status="idle",s,track,old,request=0,previous=0,debt=0,countStart,countLen,beat,round,focusFrom;
 const input=controls({live:()=>status==="live",move:n=>steer(s,n),pause});
 function update(){
   const ghost=book.data.ghost?ghostAt(old?.trace,s.elapsed):null;
   paint.draw(s,ghost,book.data.paint,reduce.matches);
   const index=track.getRow(s.s),d=track.data.rows[index],target=track.gates[s.passed];
   set("checkpoint",d.tag+(d.price?"　"+fix(d.price):""));
   set("time",fmtTime(s.elapsed));set("speed",Math.round(s.speed*3.6));
   set("hits",s.clears+" / "+track.gates.length);
   const share=Math.round(100*s.s/track.length);
   measure.style.transform="scaleX("+s.s/track.length+")";
   if(distance.getAttribute("aria-valuenow")!==String(share))distance.setAttribute("aria-valuenow",share);
   tank.style.transform="scaleX("+s.energy/100+")";set("energy-text",Math.floor(s.energy)+"%");
   const lane=target?target.lane:3;
   lanes.forEach((el,i)=>{
     el.classList.toggle("me",i===s.lane+1);
     el.classList.toggle("correct",i===lane+1);
   });
   const laneText=target?["왼쪽","가운데","오른쪽"][lane+1]+" "+Math.max(1,Math.ceil(target.at-s.s))+" m":"결승선";
   set("lane-name",laneText);
   set("delta",ghost?(s.s-ghost.s>=0?"+":"−")+Math.round(Math.abs(s.s-ghost.s))+"m":"");
   set("impact",s.flash>0?s.notice:"");
   $("impact").dataset.kind=s.kind;
   const show=s.boosting||s.brake||s.s>track.length-82;
   $("banner").hidden=!show;
   if(show)set("banner",s.brake?"감속":s.s>track.length-82?"결승선":"BOOST");
 }
 function loop(now) {
   request=0;
   if(status==="count"){
     const elapsed=now-countStart,whole=Math.ceil((countLen-elapsed)/740);
     if(whole!==beat&&whole>=0){
       beat=whole;
       light.firstElementChild.textContent=beat;
       audio.countdown(whole);
     }
     if(elapsed>=countLen){
       status="live";previous=now;debt=0;light.hidden=true;
     }
   }
   if(status==="live"){
     const step=Math.max(0,(now-previous)/1000);
     if(step>.52){pause();return}
     debt+=step;previous=now;
     while(debt>=TICK&&!s.done){tick(s,input.input);debt-=TICK}
     update();audio.tick(s);
     if(s.done){end();return}
   }
   if(status==="count"||status==="live")request=requestAnimationFrame(loop);
 }
 function begin(resume=false){
   input.clear();panel.focus({preventScroll:true});
   status="count";countStart=performance.now();countLen=resume?1100:2220;beat=-1;
   light.hidden=false;light.firstElementChild.textContent=resume?"2":"3";
   light.lastElementChild.textContent=resume?"이어서 달립니다":(track.title+"  ·  ◀ ▶ 로 청록 게이트 통과");
   audio.on();update();
   cancelAnimationFrame(request);request=requestAnimationFrame(loop);
 }
 function launch(){
   if(status==="idle")focusFrom=document.activeElement;
   set("notice","");
   menu.hidden=true;panel.hidden=false;document.documentElement.classList.add("in-race");
   track=buildTrack(getSettings());s=start(track);
   old=book.data.races[track.key];
   set("lap-name",MARKETS[track.market]+" · "+nameOf(track.code)+" / "+(track.mode==="tour"?"일반":"프로"));
   $("share-status").textContent="";
   begin();
 }
 function pause(){
   if(status!=="count"&&status!=="live")return;
   status="paused";cancelAnimationFrame(request);audio.stop();input.clear();light.hidden=true;
   set("pause-tip",track.title+" · "+fmtTime(s.elapsed)+" · 게이트 "+s.clears+"/"+track.gates.length+"회. 좌우로 한 칸씩 이동하세요. 부스트는 길게 누릅니다.");
   info.showModal();$("resume").focus();
 }
 function review(){
   const {rows,monthly,explanation}=splits(track,s.gateLog);
   $("review").open=false;
   $("splits").innerHTML=`<table><caption>${explanation}</caption>
   <thead><tr><th scope="col">${track.close?"시각":monthly?"시작일":"월"}</th>
   <th scope="col">코스피</th><th scope="col">코스닥</th><th scope="col">게이트</th></tr></thead>
   <tbody>${rows.map(r=>`<tr><th scope="row">${r.tag}</th>${r.values.map((v,m)=>`<td class="${m===track.market?"chosen":""}">${monthly?v+"/"+r.count+"일":sign(v)}</td>`).join("")}<td class="${r.clears===r.total?"clean":""}">${r.clears}/${r.total}</td></tr>`).join("")}</tbody></table>`;
 }
 function end(){
   status="finished";input.clear();audio.finish();
   round=result(s);
   const {best,former}=book.record(track.key,round,s.trace);
   const mode=track.mode==="tour"?"일반":"프로";
   set("ending",track.course+" · "+mode);
   set("finished",best?(former?"최고 기록 경신!":"첫 완주!"):"결승선 통과");
   const diff=former?round.seconds-former:0;
   const comparison=former?(diff===0?"최고 기록과 동률입니다.":"이전 최고 기록보다 "+Math.abs(diff).toFixed(2)+"초 "+(diff<0?"빨랐습니다.":"느렸습니다.")):"다음에는 내 최고 기록에 도전해 보세요.";
   const data=track.data;
   $("summary").innerHTML=`<p class="finish-time">${fmtTime(round.seconds)} <b>${round.grade}</b></p>
    <dl><div><dt>게이트</dt><dd>${round.clears}/${round.total}</dd></div><div><dt>최대 연속</dt><dd>${round.chain}회</dd></div><div><dt>충돌</dt><dd>${round.hits}회</dd></div></dl>
    <p>${book.durable?comparison:"이 창을 닫으면 기록이 사라질 수 있습니다."}<br>최고 ${round.top} km/h · 부스트 ${round.boost.toFixed(1)}초</p>
    <p><strong>${data.label}　${NAMES[track.market]} ${fix(data.end)}</strong><br>${track.close?"전 거래일":"구간 직전 거래일"} 대비 ${sign(pct(data.before,data.end))}. ${track.close?(track.market?"코스닥은 시가보다 높은 종가로 2026년을 마쳤습니다.":"코스피는 개장 때보다 낙폭을 줄여 마감했습니다."):"이 기간 "+data.rows.length+"거래일의 등락을 달렸습니다."}</p>`;
   set("versus",NAMES[1-track.market]+" 달리기");
   review();finish.showModal();finish.scrollTop=0;
 }
 function exit(){
   cancelAnimationFrame(request);input.clear();status="idle";audio.stop();
   if(info.open)info.close();if(finish.open)finish.close();
   panel.hidden=true;menu.hidden=false;document.documentElement.classList.remove("in-race");
   select(getSettings());
   const el=focusFrom?.isConnected&&focusFrom!==document.body&&focusFrom.getClientRects().length?focusFrom:$("start");
   el.focus({preventScroll:true});el.scrollIntoView({block:"nearest"});
 }
 $("stop").onclick=pause;
 $("exit").onclick=exit;$("quit").onclick=exit;
 $("restart").onclick=()=>{info.close();launch()};
 $("resume").onclick=()=>{info.close();begin(true)};
 $("again").onclick=()=>{finish.close();launch()};
 $("versus").onclick=()=>{
   finish.close();select({...getSettings(),market:1-track.market});launch();
 };
 $("ticket").onclick=()=>{
   try{
     savePng(ticket(track,round,book.data.paint),"폐장랠리-"+track.key);
     set("share-status","기록표 PNG 저장 요청을 보냈습니다.");
   }catch{set("share-status","기록표를 저장하지 못했습니다.")}
 };
 info.addEventListener("cancel",e=>{e.preventDefault();info.close();begin(true)});
 finish.addEventListener("cancel",e=>{e.preventDefault();exit()});
 window.addEventListener("blur",pause);
 document.addEventListener("visibilitychange",()=>{if(document.hidden)pause()});
 window.addEventListener("pagehide",pause);
 window.addEventListener("resize",()=>{if(status!=="idle")update()});
 return {launch,exit,isActive:()=>status!=="idle"};
}
