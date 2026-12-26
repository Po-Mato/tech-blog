import {dayTitle,time,display,windName,observation} from "../model.js";
import {icon,stars} from "./panel.js?v=7";
import {missions,chapters,flightName,routeFor,routeHash,weatherText,parseRoute,conditions} from "./missions.js";
import {keyFor,goalValue} from "./course.js";
import {progress,liveries} from "./pilot.js?v=7";
import {collected,passportHash,tour,tripOf} from "../expedition.js";
import {patch} from "../patches.js";

export const $=name=>document.getElementById("f-"+name);
export const number=n=>n.toLocaleString("ko-KR");
export const digits=n=>String(n).padStart(2,"0");
export function fill(name,value){
  const e=$(name);
  if(e.textContent!==String(value))e.textContent=value;
}
function prose(name,text){
  const parts=text.split(/([−+]?\d+\.\d+\s*(?:m\/s|m|도|°C|cm|초|%))/g);
  $(name).replaceChildren(...parts.map((segment,i)=>{
    if(!(i%2))return segment;
    const span=document.createElement("span");
    span.className="f-numeric";span.textContent=segment;
    return span;
  }));
}
const starRow=n=>'<span class="f-stars" role="img" aria-label="별 '+n+'개">'+stars(n)+'</span>';
function specimen({body,stripe,accent,glass}){
  const fin='<path fill="'+body+'" d="M-4 -8 -49 1 -57 9 -57 14 -7 13Z"/>'+
    '<path fill="'+stripe+'" d="M-40-.8 -36-1.6 -38 13 -42 13Z M-49 1 -46 .4 -48 13 -52 13Z"/>'+
    '<path fill="'+accent+'" d="M-7 9 -57 11 -57 14 -7 14Z M-31-11h19v2h-19z"/>'+
    '<rect fill="'+body+'" x="-26" y="-10" width="10" height="25" rx="5"/>'+
    '<circle fill="'+accent+'" cx="-21" cy="-10" r="3"/>';
  return '<svg aria-hidden="true" viewBox="-65 -33 130 74" transform="rotate(-9)">'+
    '<g>'+fin+'</g><g transform="scale(-1 1)">'+fin+'</g>'+
    '<path d="M-23 31 0 22 23 31 23 35 -23 35Z" fill="'+body+'"/>'+
    '<path fill="'+body+'" d="M-10-6 Q0-34 10-6 L5 29 Q0 41-5 29Z"/>'+
    '<ellipse fill="'+accent+'" cy="0" rx="9" ry="13"/><ellipse fill="'+glass+'" cy="-3" rx="7.4" ry="8"/>'+
    '<path fill="'+stripe+'" d="M-8 15H8L7 20H-7Z M-3 24H3V37H-3Z"/>'+
    '<path fill="#fff" d="m-5-6 4-2 -4 6Z"/></svg>';
}
export function alternate(c){
  const route={...c.route,index:-1,day:c.route.day==="now"?"prev":"now"};
  return conditions(c.station,route)?route:null;
}
export function reportLine(c){
  if(!c.weather)return c.station.name+" "+dayTitle(c.route.day)+" "+time(c.hour)+"에 비행에 필요한 관측값이 없습니다. 다른 시각을 선택해 주세요.";
  if(!c.quick)return c.ref.fact;
  const other=alternate(c);
  let comparison="";
  if(other){
    const air=c.weather.air-conditions(c.station,other).air;
    comparison=" "+dayTitle(other.day)+" 같은 시각과 기온이 "+(air===0?"같아요.":display(Math.abs(air),"도 ")+(air>0?"높아요.":"낮아요."));
  }
  return "기온은 "+display(c.weather.air,"°C")+", 체감온도는 "+display(c.weather.feel,"°C")+"였어요. "+(c.weather.dir===16?"바람은 정온으로 기록됐어요.":windName(c.weather.dir)+"이 초속 "+display(c.weather.speed,"m")+"로 불었어요.")+comparison;
}
export function journal({stations,book,select,paint}){
  const data=book.data;
  let near;
  function show(name){
    const el=$(name);el.showModal();el.scrollTop=0;
    el.querySelector(".f-dialog-content").scrollTop=0;
  }
  for(const dialog of document.querySelectorAll(".f-dialog")){
    dialog.querySelectorAll("[data-dismiss]").forEach(el=>el.onclick=()=>dialog.close());
    dialog.addEventListener("click",e=>{
      if(e.target!==dialog)return;
      const rect=dialog.getBoundingClientRect();
      if(e.clientY<rect.top||e.clientY>rect.bottom||e.clientX<rect.left||e.clientX>rect.right)dialog.close();
    });
  }
  function hideAll(){
    for(const dialog of document.querySelectorAll(".f-dialog[open]"))dialog.close();
  }
  function paintOptions(){
    const {count}=progress(data);
    $("liveries").innerHTML=liveries.map((l,i)=>{
      const opened=count>=l.count,selected=data.skin===i;
      return '<button class="f-palette" aria-pressed="'+selected+'" data-paint="'+i+'" '+(opened?"":"disabled")+'>'+
        specimen(l)+l.name+'<small>'+(selected?"사용 중":opened?"도색 선택":icon("lock")+"임무 "+l.count+"개 완수")+'</small></button>';
    }).join("");
    $("liveries").querySelectorAll("[data-paint]").forEach(el=>el.onclick=()=>{
      $("paints").close();paint(+el.dataset.paint);
    });
    show("paints");
  }
  function choice(route,c){
    const selected=routeHash(route)===routeHash(c.route);
    const s=stations.find(x=>x.id===route.id),key=keyFor({...route,quick:route.index<0,route});
    const saved=data.records[key];
    const open='<button data-route="'+routeHash(route)+'"'+(selected?' aria-current="true"':'')+'>';
    if(route.index<0){
      return open+'<span>'+flightName(s,route)+'</span><small>'+number(saved.score)+'점</small></button>';
    }
    return open+'<span>'+digits(route.index+1)+' · '+s.name+'</span>'+starRow(saved?.stars||0)+
      '<b>'+missions[route.index].title+'</b><small>'+time(route.hour)+' · '+(saved?number(saved.score)+'점':'도전 가능')+'</small></button>';
  }
  function stampBook(c,name){
    const {places,at,all}=collected(data.stamps,stations);
    const button=$(name),canvas=button.querySelector("canvas");
    const n=tripOf(c.id),earn=n?at[n-1]===4:all;
    const ctx=canvas.getContext("2d");
    ctx.clearRect(0,0,202,202);patch(ctx,n,101,101,202,earn);
    button.querySelector("strong").textContent=places+" / 97";
    button.querySelector("small").textContent=all?"전국 97곳 탐사 완료":n&&earn?tour(n).name+" 휘장 획득":"26일 비행으로 도장을 모으세요";
    button.href=c.route.day==="now"&&c.weather?passportHash(c):"#passport";
  }
  function log(c){
    book.refresh();stampBook(c,"book-passport");
    const p=progress(data);
    $("stat").innerHTML='<span>완수 '+p.count+' / 12</span><span>별 '+p.total+' / 36</span><span>비행 '+number(data.flights)+'회</span>';
    $("courses").innerHTML=chapters.map((label,i)=>'<h3>'+(i+1)+'장 · '+label+'</h3><div class="f-log-grid">'+
      Array.from({length:4},(_,j)=>choice(routeFor(i*4+j),c)).join("")+'</div>').join("");
    $("history").innerHTML=data.recent.length?'<h3>최근 완주한 자유 비행</h3>'+data.recent.map(key=>{
      const route=parseRoute("#flight/"+key.replaceAll(".","/"),stations);
      return route.index<0?choice(route,c):"";
    }).join(""):"";
    $("book").querySelectorAll("[data-route]").forEach(el=>el.onclick=()=>{
      $("book").close();select(parseRoute(el.dataset.route,stations));$("start").focus({preventScroll:true});
    });
    show("book");
  }
  $("hour").innerHTML=Array.from({length:24},(_,i)=>'<option value="'+i+'">'+digits(i)+'시</option>').join("");
  $("near").onclick=()=>select(near);
  function lobby(c){
    const {weather:w,quick,route,hour,index,station}=c;
    const record=data.records[keyFor(c)],p=progress(data);
    stampBook(c,"passport");
    $("storage").hidden=book.stored();
    $("free").setAttribute("aria-pressed",quick);
    $("story").setAttribute("aria-pressed",!quick);
    $("episode").hidden=quick;$("custom").hidden=!quick;
    fill("total",p.count+" / 12");
    fill("paint",liveries[data.skin].name);
    if(quick){
      fill("station",station.name);$("hour").value=hour;$("day").value=route.day;
      for(const option of $("hour").options){
        const valid=!!conditions(station,{...route,hour:+option.value});
        option.textContent=digits(+option.value)+"시"+(valid?"":" –");
        option.setAttribute("aria-description",valid?"관측 기록 있음":"관측 기록 없음");
      }
    }else{
      fill("m-id",digits(index+1));
      fill("m-name",c.title);
      $("prev").disabled=index===0;
      $("next").disabled=index===missions.length-1;
    }
    $("origin").innerHTML=w?(quick?icon("clock")+"약 "+c.duration+"초":icon("pin")+station.name+" "+hour+"시"):"";
    $("temp").innerHTML=w?icon("temp")+display(w.air,"°C"):"";
    $("wind").innerHTML=w?icon("wind")+windName(w.dir)+" "+display(w.speed,"m/s"):"";
    $("readings").hidden=!w;
    $("actions").hidden=!w;
    $("demo").hidden=!w;
    $("nodata").hidden=!!w;
    if(!w){
      const valid=Array.from({length:24},(_,i)=>({...route,hour:i})).filter(r=>conditions(station,r));
      near=valid.sort((a,b)=>Math.abs(a.hour-hour)-Math.abs(b.hour-hour))[0];
      $("near").hidden=!near;
      if(near)fill("near",near.hour+"시 기록 보기");
    }
    fill("section-title",flightName(station,route)+" 관측");
    prose("report",reportLine(c));
    fill("impact",weatherText(w));
    fill("mission-heading","이번 비행의 목표"+(w?" · 약 "+c.duration+"초":""));
    fill("instructions",!quick?c.ref.lesson:"관측 지점과 시각이 같으면 두 날짜의 고리 배치도 같아요. 날짜를 바꿔 바람의 세기와 기온에 따라 비행이 어떻게 달라지는지 확인하세요.");
    $("tasks").innerHTML=w?c.aims.map(label=>'<li>'+icon("star")+label+'</li>').join(""):"";
    fill("personal",record?"이 기기의 최고 기록 "+number(record.score)+"점 · 별 "+record.stars+"개 · 최대 "+record.chain+"연속":"");
    for(const name of ["source-now","station-link"])document.getElementById(name).href=observation(route.day,hour);
  }
  function receipt(r,res,entry,next){
    const c=r.course;
    fill("end-place",flightName(c.station,c.route)+" · "+(r.practice?"연습":c.quick?"자유 비행":"임무 "+digits(c.index+1)));
    fill("end-title",r.practice?"연습 완료":res.clear?entry.before.count===11&&entry.after.count===12?"12개 임무 완수":c.quick?"자유 비행 성공":"임무 완수":res.reached?"관측 고리 부족":"기체의 열 소진");
    $("stars").innerHTML=stars(res.stars);$("stars").setAttribute("aria-label","별 "+res.stars+"개");
    fill("end-score",number(res.score));
    fill("record-label",r.practice?"연습 점수":entry.better&&book.stored()?"새 최고 기록":res.clear?"완주 보너스 +"+number(res.bonus):"비행 점수");
    $("objectives").innerHTML=c.aims.map((name,i)=>{
      const value=i===1?goalValue(c.ref.goal,r)+(c.ref.goal[0]==="energy"?"%":""):r.caught+" / "+c.rings.length;
      return '<li class="'+(res.goals[i]?"scored":"")+'">'+icon(res.goals[i]?"check":"minus")+name+'<small>'+value+'</small></li>';
    }).join("");
    const unlocked=entry?.unlock;
    const stamp=entry?.stamp;
    $("seal").hidden=!stamp;
    if(stamp){
      const total=Object.keys(data.stamps).length;
      const label=total===stations.length&&stamp.first?"전국 97곳 탐사 완료":stamp.earned?tour(stamp.earned).name+" 휘장 획득":
        stamp.first?c.station.name+" 도장 획득":stamp.newHour?time(c.hour)+" 탐사 완료":c.station.name+" 도장";
      $("seal").innerHTML=icon("check")+' '+label+' · 수첩 '+total+'/97 '+icon("right");
      $("seal").href=passportHash(c);
    }
    fill("reward",unlocked?unlocked.name+" 도색 개방":r.practice?"연습 결과는 일지에 남지 않아요.":!book.stored()?"이 탭에서만 기록을 유지합니다.":"최대 "+r.bestChain+"연속 · 정중앙 "+r.center+"회 · 충돌 "+r.hits+"회");
    prose("brief-end",res.clear?reportLine(c):res.reached?"조준점을 따라 고리 "+c.need+"개를 지나세요. 연습 비행으로 속도를 늦출 수 있어요.":"주황 고리를 통과하면 열을 더 많이 보충할 수 있어요. 집중 비행으로 충돌을 한 번 막을 수 있어요.");
    const label=r.practice?"실전 비행":!res.clear?"연습 비행":next?(next.index<0?dayTitle(next.day)+"에 비행":"다음 임무"):"관측 일지";
    const twin=alternate(c);
    fill("compare-day",twin?dayTitle(twin.day)+"과 비교":"무풍과 비교");
    fill("continue",label);fill("file-note","");
  }
  return {log,paintOptions,show,hideAll,lobby,receipt};
}
