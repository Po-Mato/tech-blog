import {dayTitle,fragment,time} from "../model.js";
import {missions} from "../flight/missions.js";
import {liveries} from "../flight/liveries.js";
import {models,hangarLink} from "../fleet.js";
import {operations,sections} from "../tower/campaign.js";
import {itineraries,passportHash} from "../expedition.js";
import {stories} from "../aerial/journey.js";
import {collection} from "../aerial/library.js";
import {viewLink,remaining,printLink} from "../aerial/album.js";
import {focusName,deg,reading} from "./weather.js";
import {trainHash} from "./ride.js";
import {icon,icons} from "./panel.js";
import {spots} from "./controls.js";

const two=i=>String(i).padStart(2,"0");
const row=(main,second)=>'<span><b>'+main+'</b><small>'+second+'</small></span>';
const link=(href,main,sub,image="right")=>'<a href="'+href+'">'+row(main,sub)+icon(image)+'</a>';
const item=(key,title,sub,info)=>'<button data-b-zone="'+key+'">'+icon(icons[key])+row(title,sub)+'<em>'+info+'</em></button>';
const roster=(title,note,content,cols="")=>'<section class="b-log"><div class="b-bar"><h3>'+title+'</h3><p>'+note+'</p></div><div class="b-list '+cols+'">'+content+'</div></section>';
const ribbon=(value,total)=>value+" / "+total;
const stars=n=>n?"별 "+n+"개":"도전 전";
const other=s=>s.day==="now"?"전날":"다음 날";
export function change(s){
  if(s.diff==null)return s.feel==null?"이 시각의 체감온도 관측이 없어요.":"같은 시각의 비교 기록이 없어요.";
  return other(s)+" 같은 시각"+(s.diff?"보다 "+deg(Math.abs(s.diff))+(s.diff<0?" 낮아요":" 높아요"):"과 체감온도가 같아요");
}
export const tuple=s=>[s.id,s.day==="now"?26:25,s.hour].join("/");
export function directions(s){
  const k=tuple(s),available=s.air!=null&&s.feel!=null&&s.speed!=null&&s.direction!=null;
  return {map:fragment({...s,metric:1}),both:"#replay/"+k+"/1/50",free:available?"#flight/s/"+k:null,
    lab:available?"#lab/"+k:null,relief:"#terrain/from/"+k+"/1"};
}
export function notices(s,stats,ticket){
  const {flight:f,tower:t,gallery:g,hangar:h,stamps:p}=stats;
  const {lab,map}=directions(s);
  const n=t.stage.number;
  const [i,date]=g.tag.split("/");
  const soon=ticket.ahead||1;
  return {
    field:[focusName.field,"6개 건물","비행과 촬영을 마치면 기지에 불이 켜져요. 열차를 타고 26일의 여섯 순간을 먼저 만나 보세요.",
      ticket.complete?"열차 승차권 보기":ticket.tried?"열차 이어 타기":"한파 열차 타기",trainHash(soon)],
    flight:["비행대 활주로",ribbon(f.count,12),missions[f.mission].title+" · "+missions[f.mission].lesson,
      (f.mission+1)+"번 임무 "+(f.stars[f.mission]?"다시 비행":"시작"),f.href],
    tower:["한파 관제탑",ribbon(t.solved,24),dayTitle(t.stage.day)+" ‘"+operations[n-1].name+"’ · 바람과 추위를 읽고 연료를 아끼는 항로를 짜세요.",
      "작전 "+n+(t.unfinished?" 이어하기":t.solved===24&&t.dates===48?" 다시 도전":" 시작"),t.href],
    studio:["하늘 사진관",ribbon(g.count,g.total),date+"일 ‘"+stories[+i-1][0]+"’ · 날면서 풍경을 담아요. 구도와 시각을 맞추면 금빛 사진을 얻어요.",
      "장면 "+(g.index+1)+" 촬영하기",g.href],
    hangar:["비행대 격납고","기체 "+ribbon(h.open,5),models[h.hull].name+" · "+liveries[h.skin].name+" 도색을 쓰고 있어요. 관제탑 한 장을 완수할 때마다 기체 한 대가 열려요.",
      "기체와 도색 바꾸기",h.href],
    post:["탐사 우체국",ribbon(p.places,97),"26일 비행을 마치면 지점 도장이 찍혀요. 추천 코스를 완주하고 지붕 옆에 여섯 깃발을 모아 보세요.",
      "전국 탐사 수첩 열기","#passport"],
    power:["기상 관측소",time(s.hour),"왼쪽 노란 기둥은 기온, 오른쪽 파란 기둥은 체감온도예요. "+(lab?"바람을 바꾸면 얼마나 달라질까요?":"관측이 비어 있는 값은 가로줄로 표시해요."),
      lab?"체감온도 실험하기":"이 시각 지도 보기",lab||map]
  };
}
export function overview(stats,ticket){
  const {flight:f,tower:t,gallery:g,hangar:h,stamps:p}=stats;
  const bodies=[
    ["열두 번의 비행","활주로의 임무등","별 "+ribbon(f.total,36)],
    ["항로 설계","이틀간 완수한 작전",ribbon(t.dates,48)],
    ["항공 촬영","추천 항로의 금빛 사진",g.gold+"장"],
    ["나의 비행기",models[h.hull].kind+" · "+models[h.hull].name,"도색 "+ribbon(h.paints,6)],
    ["전국 탐사","추천 코스 기념 배지",ribbon(p.patches,6)],
    ["온도와 바람","눈금판에서 이틀 비교","97곳"]
  ];
  const sub=ticket.tried?"열차 "+ribbon(ticket.tried,6)+"곳 방문":"건물을 선택하면 세부 기록을 볼 수 있어요.";
  return roster("기지에서 무엇을 해 볼까요?",sub,spots.map((k,i)=>item(k,...bodies[i])).join(""),"b-houses");
}
function runway(f,stations){
  const routes=missions.map(({title,id,hour},i)=>{
    const name=stations.find(s=>s.id===id).name;
    return link("#flight/m/"+(i+1),two(i+1)+" · "+title,name+" "+time(hour)+" · "+stars(f.stars[i]));
  }).join("");
  return roster("12월 26일 비행 일지","별 "+ribbon(f.total,36)+" · 실제 바람과 기온이 달라져요.",routes,"b-fours")+
    roster("조종 연습","구간 훈련과 시범 비행에는 점수 부담이 없어요.",
      link(f.lesson,"고리 다섯 개 연습","임무 "+(f.mission+1)+" · 0.5배속","target")+link("#flight/demo/11","고산의 두 바람","25일과 26일 · 같은 조작","film"),"b-pair");
}
function beacon(t){
  return [26,25].map((d,i)=>{
    const log=t.day[i];
    const rows=operations.map(({name,number:n})=>link("#tower/"+n+"/"+d,two(n)+" · "+name,
      (t.unfinished===n+"/"+d?"이어하기":stars(log.levels[n-1]))+" · "+sections[Math.floor((n-1)/6)])).join("");
    return roster(d+"일 관제 일지","작전 "+ribbon(log.total,24)+" · 별 "+ribbon(log.signals,72),rows,"b-fours");
  }).join("");
}
function garage(h){
  const rows=models.map(({name,kind},i)=>{
    const {open,completed}=h.aircraft[i];
    return link(hangarLink(i),name+" · "+kind,i===h.hull?"사용 중":open?"기체 보기":"관제탑 "+i+"장 · "+ribbon(completed.length,6),"garage");
  }).join("");
  return roster("다섯 대의 비행기","관제탑에서 날짜에 관계없이 한 장의 작전 6개를 풀면 새 기체를 얻어요.",rows)+
    roster("기체 도색","12개 비행 임무에서 도색 6종을 모아 보세요.",liveries.map(({name,body,count},i)=>
      '<a href="'+h.href+'"><i class="b-paint" style="background:'+body+'"></i>'+row(name,i===h.skin?"사용 중":i<h.paints?"보유 중":"비행 임무 "+count+"개 완수")+icon("right")+'</a>').join(""));
}
function mail(p){
  return roster("여섯 코스의 기념 배지","26일 비행 기록 · 서로 다른 시각 "+ribbon(p.hours,p.slots)+"개",
    itineraries.map(({name,stops,tag},i)=>link(passportHash({id:stops[0][0],hour:stops[0][1]}),
      name+" · "+ribbon(p.at[i],4),tag,p.at[i]===4?"checkmark":"book")).join(""));
}

export function albums(gallery,book){
  return [26,25].map((d,i)=>{
    const stat=gallery.day[i];
    return roster(d+"일 비행 앨범","사진 "+ribbon(stat.count,stat.total)+" · 금빛 "+stat.gold+"장",
      stories.map(([name],j)=>{
        const tag=j+1+"/"+d,plan={tag};
        const missing=remaining(book,plan);
        const shortcut=viewLink(plan,missing[0]??0);
        const frames=[0,1,2].map(k=>{
          const photo=book.photos[tag]?.[k];
          const href=photo?printLink(plan,photo.settings):viewLink(plan,k);
          const label=photo?["","동","은","금"][photo.grade]+" "+photo.score:"촬영";
          return '<a class="b-shot" href="'+href+'" data-grade="'+(photo?.grade||0)+'" aria-label="'+(k+1)+' '+label+' · '+name+'"><span>'+(k+1)+'</span> '+label+'</a>';
        }).join("");
        return '<div class="b-contact"><a href="'+shortcut+'">'+row(two(j+1)+" · "+name,missing.length?"다음 장면 "+(missing[0]+1):"세 장 완성")+icon("camera")+'</a><div>'+frames+'</div></div>';
      }).join(""));
  }).join("");
}
function station(s,stations){
  const a=reading(stations,{...s,day:"prev"}),b=reading(stations,{...s,day:"now"});
  const column=r=>'<button data-b-day="'+r.day+'" aria-pressed="'+(s.day===r.day)+'">'+
    row(dayTitle(r.day)+" · 기온 "+deg(r.air),"체감 "+deg(r.feel)+" · "+r.wind)+icon("swap")+'</button>';
  const scenes=[
    [100,7,"체감온도가 가장 낮은 순간"],
    [108,12,"영하로 돌아선 한낮"],
    [185,15,"제주 서쪽의 북북서풍"]
  ].map(([id,hour,note])=>{
    const v=reading(stations,{id,day:"now",hour});
    return '<button data-b-jump="'+id+'-'+hour+'">'+row(v.place+" "+time(hour)+" · "+deg(v.feel),note)+icon("temp")+'</button>';
  }).join("");
  return roster(s.place+" · "+time(s.hour),"날짜를 누르면 모형의 온도계와 풍차가 바뀝니다.",column(a)+column(b),"b-pair")+
    roster("12월 26일 세 순간","정시 관측 체감온도",scenes);
}
export function details(view,s,stats,ticket,stations){
  const {flight,tower,gallery,hangar,stamps}=stats;
  const lookup={
    field:()=>overview(stats,ticket),
    flight:()=>runway(flight,stations),
    tower:()=>beacon(tower),
    hangar:()=>garage(hangar),
    post:()=>mail(stamps),
    power:()=>station(s,stations),
    studio:()=>albums(gallery,collection(stations).data)
  };
  return lookup[view.zone]();
}
export function nearby(s){
  const {lab,map,free,both,relief}=directions(s);
  const options=[free?link(free,"자유 비행","이 시각의 바람으로","fly"):'<button data-b-zone="power">'+row("관측소","기록이 있는 순간 선택")+icon("temp")+'</button>',
    lab?link(lab,"체감 실험실","바람의 세기 바꾸기","wind"):link(map,"한파 지도","기록이 있는 시각 찾기","globe"),
    link(both,"이틀 겹쳐 보기","25일과 26일 나란히","split"),
    link(relief,"입체 지형도","산 너머 관측값 살피기","relief")];
  return roster(s.label,s.air==null||s.feel==null?"일부 기록이 비어 있어요.":"다른 화면에서도 같은 기록을 살펴보세요.",options.join(""),"b-fours");
}
