import {display,kind} from "../model.js";
import {formatKm,depthLabel} from "../terrain/section.js";
import {two,reading} from "./journey.js";
import {labelFor} from "./exposure.js";
import {get,write,icon,toggle,ribbons} from "./panel.js";

const delta=(n,suffix="°C")=>display(Math.abs(n),suffix);
export function weather(plan,spot){
  const {day,obs}=plan,j=spot.index===0?0:1;
  const o=obs[j],diff=obs[0].feel-obs[1].feel;
  const rival=obs[1-j],alt=day==="now"?"prev":"now";
  const then=reading(o.station,alt,o.hour);
  const target=alt==="prev"?"전날":"다음 날";
  if(!then)return rival.name+"에서 같은 시각 기록한 체감온도는 "+rival.chill+"예요.";
  if(!diff&&spot.index===2)return "두 지점에서 같은 시각 기록한 체감온도는 "+o.chill+"로 같아요.";
  const gap=o.feel-then.feel;
  if(spot.index===0){
    let sentence=target+" 같은 시각 체감온도는 "+then.chill+". ";
    if(!gap)return sentence+"두 날의 체감온도가 같아요.";
    return sentence+(alt==="prev"?"26일":"25일")+"이 "+delta(gap)+" 더 "+(gap<0?"추워요.":"따뜻해요.");
  }
  const flipped=(o.temp-rival.temp)*(o.feel-rival.feel)<0;
  if(flipped)return rival.name+"보다 기온은 "+delta(o.temp-rival.temp)+(o.temp>rival.temp?" 높지만":" 낮지만")+
    " 체감온도는 "+delta(diff)+(o.feel>rival.feel?" 높아요.":" 낮아요.");
  return "출발지 "+obs[0].name+"보다 체감온도가 "+delta(diff)+(o.feel>rival.feel?" 높아요.":" 낮아요.")+
    " 두 지점의 풍속 차이는 "+delta(o.speed-rival.speed,"m/s")+"예요.";
}
export function location(site,shot,t=shot.t){
  if(shot.station)return {heading:shot.station.name,measure:"체감온도",large:shot.station.chill,
    facts:[["기온",shot.station.air],["바람",shot.station.wind]]};
  const d=site.tr.distance;
  return {heading:"지형 단면",measure:site.tr.left.name+"에서",large:formatKm(d*t),
    facts:[["이 지점",depthLabel(site.value(t))],["전체",formatKm(d)]]};
}
export function caption(world,index,t){
  const shot=world.shots[index];
  if(shot.station)return weather(world.plan,shot);
  const {site}=world;
  const below=site.value(t??shot.t)<-5;
  const ref=below?"두 곳 사이 바다에는 해저 지형이 이어져요.":"출발지와 도착지를 곧게 이은 단면의 높이예요.";
  return ref+" 이 장면에는 중간 지점의 날씨를 넣지 않았어요.";
}

const units=s=>s.replace(/(−?\d+(?:\.\d+)?(?:°C|m\/s|km))/g,'<span class="x-unit">$1</span>');
export function viewFacts(world,index){
  const {plan,shots,site}=world;
  const shot=shots[index],info=location(site,shot);
  write("type",info.measure);write("place",info.heading);
  write("reading",info.large);
  get("numbers").innerHTML=info.facts.map(([title,value])=>"<div><span>"+title+"</span><b>"+value+"</b></div>").join("");
  get("blurb").innerHTML=units(caption(world,index));
  write("route",plan.pair+"  ·  "+formatKm(site.tr.distance));
  write("name",plan.name);
  write("when",plan.label);
  write("num",plan.index>=0?"FILM  "+two(plan.index+1)+" / 12":"FREE");
  toggle("day-"+plan.date,true);toggle("day-"+(51-plan.date),false);
  for(const n of [25,26])get("day-"+n).disabled=n!==plan.date&&!plan.reverse;
}
export function filmstrip(world,index,data){
  const {plan,shots}=world;
  const row=data.photos[plan.tag]??[];
  for(const [i,shot] of shots.entries()){
    const button=get("chapter-"+i),name=shot.station?.name||"풍경";
    button.querySelector("b").textContent=name;
    const entry=row[i];
    button.querySelector(".x-mark").innerHTML=entry?ribbons(entry.grade,entry.score):labelFor(shot)+(i===1?" 촬영":" 지점");
    toggle("chapter-"+i,i===index);
  }
  get("best").hidden=!row[index];
  get("start").querySelector("span").textContent=row[index]?"다시 촬영":"촬영 시작";
  get("strip").hidden=get("printall").hidden=![0,1,2].every(n=>row[n]);
  write("saved","이 구간 "+row.filter(Boolean).length+" / 3장");
}

export function result(world,item,saved,source){
  const shared=source==="shared",best=source==="best";
  const {plan,site,shots}=world;
  const {settings,grade,score,target}=item;
  const {index}=settings;
  const shot=shots[index],info=location(site,shot,item.t);
  write("subject",index===1?plan.pair:info.heading+" · "+labelFor(shot));
  write("byline",plan.label);
  write("result",shared?"사진 감상":best?"나의 최고 사진":grade===3?"금빛 한 컷":grade?"촬영 성공":"다시 도전");
  get("grade").innerHTML=grade?ribbons(grade,score):'<span>'+score+'점</span>';
  const scores=[["중심",target.position,50],["배율",target.lens,25],["순간",target.timing,25]];
  get("scores").innerHTML=scores.map(([title,n,m])=>'<div><span>'+title+'</span><span><i style="width:'+n/m*100+'%"></i></span><b>'+n+'<small> / '+m+'</small></b></div>').join("");
  let line=shot.station?kind(1)+" "+shot.station.chill+" · "+shot.station.wind:info.measure+" "+info.large+" · "+info.facts[0][1];
  let feedback=caption(world,index,item.t);
  if(!shared&&!best&&grade<3)feedback=!target.entire?"기체가 테두리 밖으로 나갔어요. 날개까지 들어오도록 네모를 옮겨 보세요.":target.position<41?
    "기체의 동체를 한 번 누르면 같은 곳에 네모의 중심이 놓여요.":target.lens<21?"날개가 원의 가장자리에 닿도록 배율을 조절해 보세요.":
    "순간을 멈추고 시간 막대의 가운데를 노려 보세요.";
  get("detail").innerHTML="<strong>"+units(line)+"</strong>"+units(feedback);
  write("keep",shared?"사진 감상은 내 기록에 포함되지 않아요.":best?"이 구간에서 남긴 내 사진이에요. 색감을 바꾸면 앨범에도 반영돼요.":saved?"이 구도가 앨범의 최고 기록으로 남았어요.":grade?"앨범에 더 높은 점수가 남아 있어요.":"55점부터 앨범에 남아요. 이 사진도 따로 저장할 수 있어요.");
  get("advance").querySelector("span").textContent=index===2?"다음 구간":"다음 촬영";
  get("download").innerHTML=icon("save")+" 사진 저장";
}
