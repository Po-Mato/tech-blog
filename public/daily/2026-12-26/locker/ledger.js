// Only these four game books are portable. Never enumerate origin storage.
import {parsePilot,logbook} from "../flight/pilot.js?v=7";
import {fleet} from "../fleet.js";
import {collection} from "../aerial/library.js";
import {decodeAlbum,encodeAlbum,albumKey} from "../aerial/album.js";
import {recover as readTower,STORAGE} from "../tower/log.js";
import {journal,recover as readHearth,entry,storage,keepCustom} from "../hearth/journal.js";
import {assemble} from "../hearth/routes.js";
import {compact,play} from "../hearth/circuit.js";

export const keys={
  flight:"coldmap.sky.26.v1",tower:STORAGE,aerial:albumKey,hearth:storage
};
export const games=Object.keys(keys);
export function shelves(stations){
  const flight=logbook(stations),team=fleet(stations),aerial=collection(stations),hearth=journal(stations);
  const tower=team.log;
  const all={flight,tower,aerial,hearth};
  function read(){
    flight.refresh();team.refresh();aerial.refresh();hearth.refresh();
    return Object.fromEntries(games.map(name=>[name,all[name].data]));
  }
  return {read,get:team.get,stations,all,
    persistent:()=>flight.stored()&&tower.stored()&&hearth.stored()&&aerial.persistent()};
}
// Write the norm used by each game, without optional device settings.
export function portable({flight,tower,aerial,hearth}){
  const {flights,records,recent,stamps}=flight;
  const {last,plans}=tower;
  const best=Object.fromEntries(Object.entries(tower.records).map(([key,v])=>[key,v.plan]));
  return {flight:{flights,records,recent,stamps},tower:{last,plans,best},
    aerial:JSON.parse(encodeAlbum(aerial)),hearth:hearth.list};
}
export function stored(data){
  return {flight:JSON.stringify(data.flight),tower:JSON.stringify(data.tower),
    aerial:encodeAlbum(data.aerial),hearth:JSON.stringify(data.hearth)};
}
export function fromFields(data,{stations,get}){
  const {best,plans,last}=data.tower;
  const records=Object.fromEntries(Object.entries(best).map(([key,plan])=>[key,{plan}]));
  const flight=parsePilot(JSON.stringify(data.flight),stations);
  const tower=readTower(JSON.stringify({records,plans,last}),get);
  const aerial=decodeAlbum(JSON.stringify(data.aerial),stations);
  const hearth=readHearth(stations,JSON.stringify({list:data.hearth}));
  // recover() validates identifiers. Re-evaluate drafts and wins eagerly
  // for transfer, as a partial plan may carry a valid *earlier* win.
  hearth.list=hearth.list.flatMap(({key})=>{
    const stage=assemble(stations,key);
    if(!stage)return [];
    const {draft,win}=entry(stage,hearth);
    return draft.length||win?[{key,draft:compact(draft),win:win?compact(win.actions):""}]:[];
  });
  return {flight,tower,aerial,hearth};
}

export function summarize(data,stations){
  const {flight,tower,hearth,aerial}=data;
  const wins=hearth.list.filter(row=>row.win);
  const underway=hearth.list.filter(({key,draft})=>{
    if(!draft)return false;
    const stage=assemble(stations,key);
    return !play(stage,entry(stage,hearth).draft).done;
  });
  const stamps=Object.values(flight.stamps);
  const popcount=n=>{let k=0;while(n){k++;n&=n-1}return k};
  return {
    flight:Object.keys(flight.records).length,
    flights:flight.flights,
    stamps:stamps.length,hours:stamps.reduce((n,bits)=>n+popcount(bits),0),
    tower:Object.keys(tower.records).length,plans:Object.keys(tower.plans).length,
    aerial:Object.values(aerial.photos).reduce((n,row)=>n+row.filter(Boolean).length,0),
    hearth:wins.length,drafts:underway.length
  };
}

// Retain local free-play slots, including recent order. A full book
// should never drop a local slot merely because a file was opened.
function slots(here,there,max){
  const added=there.filter(key=>!here.includes(key)),all=[...here,...added];
  return {keep:all.slice(0,max),skipped:Math.max(0,all.length-max)};
}
export function merge(local,file,stations){
  const a=local.flight,b=file.flight;
  const flights=slots(a.recent,b.recent,40);
  const flight={...a,records:{...a.records},stamps:{...a.stamps},recent:flights.keep,
    flights:Math.max(a.flights,b.flights)};
  for(const [key,mask] of Object.entries(b.stamps))flight.stamps[key]=(flight.stamps[key]||0)|mask;
  for(const [key,item] of Object.entries(b.records)){
    if(key.startsWith("s.")&&!flights.keep.includes(key))continue;
    const before=a.records[key];
    const better=!before||item.score>before.score||item.score===before.score&&!before.trace&&item.trace;
    flight.records[key]={...(better?item:before),stars:Math.max(item.stars,before?.stars??0)};
  }

  const x=local.tower,y=file.tower;
  const tower={...x,records:{...x.records},plans:{...x.plans},last:x.last??y.last};
  for(const [key,plan] of Object.entries(y.plans))if(!x.plans[key])tower.plans[key]=plan;
  for(const [key,item] of Object.entries(y.records)){
    if(!x.records[key]||x.records[key].spent>item.spent)tower.records[key]=item;
  }

  const photos=slots(local.aerial.recent,file.aerial.recent,24);
  const aerial={photos:{...local.aerial.photos},recent:photos.keep};
  for(const [key,row] of Object.entries(file.aerial.photos)){
    if(key.startsWith("s/")&&!photos.keep.includes(key))continue;
    const before=local.aerial.photos[key]||[];
    aerial.photos[key]=row.map((shot,i)=>!before[i]||shot&&shot.score>before[i].score?shot:before[i]);
  }

  const custom=book=>book.list.map(v=>v.key).filter(key=>key.startsWith("s/"));
  const shifts=slots(custom(local.hearth),custom(file.hearth),keepCustom);
  const list=local.hearth.list.map(v=>({...v}));
  for(const item of file.hearth.list){
    const {key}=item;
    if(key.startsWith("s/")&&!shifts.keep.includes(key))continue;
    const cur=list.find(v=>v.key===key);
    if(!cur){list.push({...item});continue}
    const stage=assemble(stations,key);
    const before=entry(stage,local.hearth),other=entry(stage,file.hearth);
    const best=before.win,alt=other.win;
    if(alt&&(!best||alt.score>best.score||alt.score===best.score&&alt.waste<best.waste))cur.win=compact(alt.actions);
    if(!cur.draft)cur.draft=item.draft;
  }
  const hearth={...local.hearth,list};
  const books={flight,tower,aerial,hearth};
  return {books,skipped:{flight:flights.skipped,aerial:photos.skipped,hearth:shifts.skipped}};
}
