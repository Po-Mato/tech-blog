import {time,display} from "../model.js";
import {activities} from "../guide.js?v=14";
import {missions,routeFor,routeHash} from "../flight/missions.js";
import {operations} from "../tower/campaign.js";
import {chapters,counterparts} from "../hearth/chapters.js";
import {overview} from "../hearth/journal.js";
import {stories} from "../aerial/journey.js";
import {viewLink} from "../aerial/album.js";
import {routes} from "../terrain/routes.js";
import {itineraries,journey,passportHash,readPassport} from "../expedition.js";

export const order=["flight","tower","hearth","aerial"];
export const titles={
  flight:{icon:"fly",name:"비행대",unit:"임무",hue:"#8befff"},
  tower:{icon:"radar",name:"관제탑",unit:"작전",hue:"#96f7c9"},
  hearth:{icon:"bolt",name:"발전소",unit:"교대",hue:"#ffd883"},
  aerial:{icon:"camera",name:"사진관",unit:"사진",hue:"#ffb9cf"}
};
export const label=(number)=>String(number).padStart(2,"0");
export function section(hash){
  const found=/^#locker\/(flight|tower|hearth|aerial)\/(26|25)$/.exec(hash);
  if(!found||found[1]==="flight"&&found[2]==="25")return {game:"flight",day:26};
  return {game:found[1],day:+found[2]};
}
export const link=({game,day})=>game==="flight"?"#locker":"#locker/"+game+"/"+day;
const dates=[26,25];
const range=({start,count})=>time(start%24)+"–"+time((start+count-1)%24);

// Each numbered campaign task is represented exactly once. Free exploration,
// practice, post-game replays and temporary train answers do not add stars.
export function atlas(stations,books){
  const byId=new Map(stations.map(s=>[s.id,s]));
  const station=id=>byId.get(id).name;
  const {flight,tower,hearth,aerial}=books;
  const info=activities(stations,flight,tower,aerial);
  const shifts=overview(stations,hearth);
  const tasks={
    flight:missions.map(({id,title,hour},i)=>{
      const record=flight.records["m."+i],href=routeHash(routeFor(i));
      const detail=station(id)+" · "+time(hour)+" · 체감 "+display(byId.get(id).now[hour][1],"°C");
      return {n:i+1,title,href,detail,day:26,grade:record?.stars||0,
        score:record?record.score.toLocaleString("ko-KR")+"점":""};
    }),
    tower:dates.flatMap(day=>operations.map(({number,name,start,ids})=>{
      const key=number+"/"+day,won=tower.records[key];
      const step=tower.plans[key]?.length||0;
      return {n:number,title:name,href:"#tower/"+key,day,grade:won?.grade||0,
        detail:station(ids[0])+" · "+time(start)+" 출발 · "+ids.length+"구간",
        draft:step&&step<ids.length?step+"구간 진행":"",score:won?"소모 "+won.spent:""};
    })),
    hearth:dates.flatMap(day=>(day===26?chapters:counterparts).map(stage=>{
      const n=stage.number,{stars,score,step}=(day===26?shifts.scores:shifts.twins)[n-1];
      return {n,title:stage.title,href:"#hearth/"+stage.tag,day,grade:stars,
        detail:station(stage.id)+" · "+range(stage),draft:step?step+"시간 진행":"",score:stars?score+"점":""};
    })),
    aerial:dates.flatMap(day=>routes.flatMap(({a,b,hour},i)=>[0,1,2].map(index=>{
      const tag=i+1+"/"+day,shot=aerial.photos[tag]?.[index];
      const grade=shot?.grade||0;
      return {n:i+1,href:viewLink({tag},index),day,grade,title:stories[i][0],index,
        detail:station(a)+" – "+station(b)+" · "+time(hour),
        subject:[station(a),"상공",station(b)][index],score:grade?shot.score+"점":""};
    })))
  };
  const sections=order.map(key=>{
    const rows=tasks[key],values=rows.map(t=>t.grade);
    const count=values.filter(Boolean).length,total=rows.length;
    const best=values.filter(v=>v===3).length;
    const next=rows.find(v=>v.draft)??rows.find(v=>!v.grade)??rows.find(v=>v.grade<3)??rows[0];
    return {...titles[key],key,rows,values,count,total,best,next,href:link({game:key,day:next.day})};
  });
  const stars=sections.flatMap(s=>s.values);
  const count=stars.filter(Boolean).length,total=stars.length;
  const gold=stars.filter(s=>s===3).length;
  const {stamps,hangar}=info;
  const tours=itineraries.map((v,i)=>{
    const target=journey(stations,flight.stamps,i+1);
    return {name:v.name,href:passportHash(target),count:stamps.at[i],total:v.stops.length,
      station:station(target.id),hour:target.hour};
  });
  const passport=passportHash(readPassport("#passport",stations,flight.stamps));
  return {sections,tours,stamps,hangar,passport,count,total,gold,
    mail:shifts.both,peak:shifts.crowns,frozen:info.tower.perfect};
}
export function page(atlas,{game,day}){
  const part=atlas.sections.find(s=>s.key===game);
  const tasks=part.rows.filter(t=>t.day===day);
  const count=tasks.filter(t=>t.grade).length,total=tasks.length;
  const best=tasks.filter(t=>t.grade===3).length;
  const pick=tasks.find(t=>t.draft)??tasks.find(t=>!t.grade)??tasks.find(t=>t.grade<3)??tasks[0];
  const action=pick.draft?"이어하기":!pick.grade?count?"다음 도전":"첫 도전":pick.grade<3?"최고 등급 도전":"다시 하기";
  return {part,tasks,count,total,best,pick,action};
}
