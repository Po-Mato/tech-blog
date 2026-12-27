import {sessionOnly} from "./locker/state.js";
import {journal} from "./hearth/journal.js";
import {collected} from "./expedition.js";
import {logbook,progress,liveries} from "./flight/pilot.js?v=7";
import {missions} from "./flight/missions.js";
import {fleet,hangarLink,models,access} from "./fleet.js";
import {tally,readKey} from "./tower/game.js";
import {operations} from "./tower/campaign.js";
import {collection} from "./aerial/library.js";
import {opened,viewLink,remaining} from "./aerial/album.js";
import {stories} from "./aerial/journey.js";

const dates=[26,25];

export function controlDesk({records,plans,last}){
  const day=dates.map(date=>tally(records,date===26?"now":"prev"));
  const entries=operations.map(({number})=>Math.max(...day.map(d=>d.levels[number-1])));
  const solved=entries.filter(Boolean).length;
  const incomplete=key=>{
    const config=readKey(key);
    return config&&plans[key]?.length>0&&plans[key].length<operations[config.number-1].ids.length;
  };
  const unfinished=[last,...Object.keys(plans)].find(incomplete);
  // Either date counts toward aircraft. After all 24, offer the still
  // unplayed versions. All routes remain selectable from the tower.
  const missing=entries.indexOf(0)+1;
  const alternate=day.findIndex(d=>d.total<operations.length);
  const key=unfinished||(missing?missing+"/26":alternate>=0?day[alternate].next+"/"+dates[alternate]:"1/26");
  return {day,entries,solved,available:entries.length,perfect:entries.filter(n=>n===3).length,unfinished,
    dates:day.reduce((sum,d)=>sum+d.total,0),stars:day.reduce((sum,d)=>sum+d.signals,0),
    href:"#tower/"+key,stage:readKey(key)};
}

export function studio(book){
  const day=dates.map(d=>opened(book,d));
  const count=day.reduce((sum,d)=>sum+d.count,0);
  const total=day.reduce((sum,d)=>sum+d.total,0);
  const gold=day.reduce((sum,d)=>sum+d.gold,0);
  const tags=Object.keys(book.photos).filter(tag=>!tag.startsWith("s/")).reverse();
  const partial=tags.find(tag=>remaining(book,{tag}).length);
  const first=Number((partial||tags[0]||"1/26").split("/")[1]);
  const order=dates[0]===first?dates:dates.slice().reverse();
  const missing=order.flatMap(date=>stories.map((_,i)=>(i+1)+"/"+date)).find(tag=>!book.photos[tag]);
  const tag=partial||missing||"1/26";
  const index=remaining(book,{tag})[0]??0;
  return {count,total,gold,day,tag,index,href:viewLink({tag},index)};
}

export function activities(stations,pilot,plans,photos,active=0){
  const flight=progress(pilot),tower=controlDesk(plans),gallery=studio(photos);
  const stamps=collected(pilot.stamps,stations);
  const aircraft=models.map((_,index)=>access(plans.records,index));
  const hull=aircraft[active]?.open?active:0;
  const hangar={hull,skin:pilot.skin,href:hangarLink(hull),aircraft,open:aircraft.filter(m=>m.open).length,
    paints:liveries.filter(l=>l.count<=flight.count).length};
  const mission=flight.count===missions.length?Math.max(0,flight.stars.findIndex(n=>n<3)):flight.next;
  const href="#flight/m/"+(mission+1);
  return {flight:{...flight,mission,href,lesson:href.replace("#flight/","#flight/drill/")+"/1/50"},
    stamps,hangar,tower,gallery};
}

export function progressFor(stations){
  const book=logbook(stations),team=fleet(stations),photos=collection(stations),power=journal(stations);
  book.refresh();photos.refresh();power.refresh();
  const index=team.refresh();
  return {...activities(stations,book.data,team.log.data,photos.data,index),
    hearth:power.summary(),saved:!sessionOnly(stations)&&power.stored()&&book.stored()&&team.log.stored()&&photos.persistent()&&team.stored()};
}

const mark=id=>document.getElementById("guide-"+id);
export function fillGuide(stations){
  const {flight,tower,gallery,hangar,stamps,hearth,saved}=progressFor(stations);
  function update(id,href,count,total,units,topic,pending=false){
    const tile=mark(id);
    tile.href=href;
    const has=count>0;
    const location=tile.querySelector(".gd-location");
    location.dataset.intro??=location.textContent;
    location.textContent=has||pending?topic:location.dataset.intro;
    const group=id==="tower"?"작전":id==="flight"?"임무":id==="hearth"?"교대":"사진";
    const prefix=pending?"이어하기":count===total?"완성":group;
    tile.querySelector(".gd-progress").textContent=has||pending?prefix+" "+count+" / "+total:total+units;
    tile.querySelector(".gd-track i").style.width=(100*count/total)+"%";
    tile.classList.toggle("gd-complete",count===total);
  }
  const {number,day}=tower.stage;
  const [index,date]=gallery.tag.split("/");
  const mission=missions[flight.mission];
  update("flight",flight.href,flight.count,missions.length,"개 임무",
    flight.count===missions.length?"별 "+flight.total+" / "+missions.length*3:(flight.mission+1)+"번째 · "+mission.title);
  update("tower",tower.href,tower.solved,tower.available,"개 작전",
    tower.dates===tower.available*2?"별 "+tower.stars+" / "+tower.available*6:(day==="now"?26:25)+"일 · "+operations[number-1].name,!!tower.unfinished);
  update("aerial",gallery.href,gallery.count,gallery.total,"장",
    gallery.count===gallery.total?"금빛 사진 "+gallery.gold+"장":date+"일 · "+stories[+index-1][0]);
  const {stage}=hearth,place=stations.find(s=>s.id===stage.id);
  const caption=stage.number?(stage.paired?"25일":"26일")+" · "+stage.number+"장 "+place.name:place.name+" · 자유 "+stage.count+"시간";
  update("hearth",hearth.href,hearth.count+hearth.paired,32,"판 · 16개 이야기",
    hearth.both===16?"별 "+hearth.stars+" / 96":caption,hearth.pending);
  mark("drill").href=flight.lesson;
  mark("passport").querySelector("small").textContent="도장 "+stamps.places+" / "+stations.length;
  mark("hangar").href=hangar.href;
  mark("hangar").querySelector("small").textContent="기체 "+hangar.open+" / "+models.length;
  mark("count").textContent=(flight.count+tower.dates+gallery.count+hearth.count+hearth.paired)+" / 164";
  mark("store").textContent=saved?"이 브라우저에 진행 기록이 남아요.":"저장이 제한돼 이 탭에서만 이어 할 수 있어요.";
  document.getElementById("guide").dataset.ready="yes";
}
