import {parse,play,compact,stars} from "./circuit.js";
import {select,assemble,address} from "./routes.js";
import {chapters} from "./chapters.js";
import {gaps} from "./weather.js";

export const storage="coldmap.hearth.26.v1";
export const keepCustom=12;
const fresh=()=>({list:[],sound:false});
function course(stations,key){
  const choice=select(stations,key);
  if(!choice)return false;
  if(choice.number)return true;
  const s=stations.find(p=>p.id===choice.id);
  return gaps(s,choice.start,choice.count).length===0;
}
export function recover(stations,raw){
  const data=fresh();
  if(!raw||typeof raw!=="string"||raw.length>12000)return data;
  let source;
  try{source=JSON.parse(raw)}catch{return data}
  data.sound=source?.sound===true;
  if(!Array.isArray(source?.list))return data;
  const used=new Set();
  let custom=0;
  for(const v of source.list){
    const key=v?.key;
    if(used.has(key)||!course(stations,key))continue;
    const draft=parse(v.draft)?.length?v.draft:"",win=parse(v.win)?.length?v.win:"";
    if(!draft&&!win)continue;
    if(key.startsWith("s/")&&++custom>keepCustom)continue;
    used.add(key);
    data.list.push({key,draft,win});
  }
  return data;
}
function winFor(stage,actions){
  if(actions?.length!==stage.count)return null;
  const state=play(stage,actions);
  if(!state?.done)return null;
  return {actions,score:state.score,waste:state.waste,grade:stars(state.score,stage.max)};
}
const better=(a,b)=>!!a&&(!b||a.score>b.score||(a.score===b.score&&a.waste<b.waste));
// Never restore a score or a lamp status from storage. Replay valid
// commands against the dated weather when the entry is actually needed.
export function entry(stage,data){
  const card=data.list.find(item=>item.key===stage.tag);
  const draft=parse(card?.draft);
  const win=winFor(stage,parse(card?.win));
  const attempt=winFor(stage,draft);
  return {draft:draft&&play(stage,draft)?draft:[],win:better(attempt,win)?attempt:win};
}
export function overview(stations,data){
  const tally=tag=>{
    if(!data.list.some(e=>e.key===tag))return {tag,stars:0,score:0,step:0};
    const stage=assemble(stations,tag);
    const {draft,win}=entry(stage,data);
    const step=draft.length&&!play(stage,draft).done?draft.length:0;
    return {tag,stars:win?.grade??0,score:win?.score??0,step};
  };
  const scores=chapters.map(c=>tally(c.tag));
  const twins=chapters.map(c=>tally(c.tag+"/25"));
  const both=twins.filter((v,i)=>v.stars&&scores[i].stars).length;
  const paired=twins.filter(v=>v.stars).length;
  const all=[...scores,...twins];
  const count=scores.filter(s=>s.stars).length;
  const gold=all.filter(s=>s.stars===3).length;
  const crowns=all.filter(s=>s.stars&&s.score===assemble(stations,s.tag).max).length;
  const stars=all.reduce((n,s)=>n+s.stars,0);
  const next=scores.find(v=>!v.stars)??twins.find(v=>!v.stars)??all.find(v=>v.stars<3)??scores[0];
  const partial=data.list.find(v=>!v.key.startsWith("s/")&&all.find(s=>s.tag===v.key)?.step);
  let tag=partial?.key??next.tag;
  const last=data.list[0];
  if(last?.key.startsWith("s/")&&last.draft){
    const stage=assemble(stations,last.key);
    const draft=stage&&entry(stage,data).draft;
    if(draft?.length&&!play(stage,draft).done)tag=stage.tag;
  }
  const stage=select(stations,tag);
  return {scores,twins,paired,both,count,gold,crowns,stars,next,tag,href:address(tag),stage,pending:!stage.number||!!partial};
}

export function makeJournal(stations,store=()=>globalThis.localStorage){
  const data=fresh();
  let previous=null,persistent=true;
  function refresh(){
    try{
      const raw=store().getItem(storage);
      if(raw===previous)return;
      const external=recover(stations,raw);
      // A stale tab or a later, lower-scoring run cannot erase a win.
      for(const card of data.list){
        if(!card.win)continue;
        const other=external.list.find(v=>v.key===card.key);
        if(!other){
          if(!card.key.startsWith("s/"))external.list.push({key:card.key,win:card.win,draft:""});
        }else if(card.win!==other.win){
          const stage=assemble(stations,card.key);
          if(better(entry(stage,data).win,entry(stage,external).win))other.win=card.win;
        }
      }
      Object.assign(data,external);
      previous=raw;
    }catch{persistent=false}
  }
  function save(){
    const raw=JSON.stringify(data);
    try{store().setItem(storage,raw);previous=raw;persistent=true}
    catch{persistent=false}
    return persistent;
  }
  function note(stage,actions){
    const run=play(stage,actions);
    if(!run)return null;
    refresh();
    const key=stage.tag;
    const before=entry(stage,data).win;
    const result=run.done?winFor(stage,actions):null;
    const improved=better(result,before);
    const win=improved?result:before;
    const draft=compact(actions);
    data.list=data.list.filter(v=>v.key!==key);
    if(win||draft)data.list.unshift({key,draft,win:win?compact(win.actions):""});
    let n=0;
    data.list=data.list.filter(v=>!v.key.startsWith("s/")||++n<=keepCustom);
    save();
    return {run,improved,win,before};
  }
  function sound(value){
    refresh();data.sound=!!value;save();
  }
  refresh();
  return {data,note,sound,refresh,stored:()=>persistent,
    read:stage=>entry(stage,data),summary:()=>overview(stations,data)};
}
const books=new WeakMap();
export function journal(stations){
  if(!books.has(stations))books.set(stations,makeJournal(stations));
  return books.get(stations);
}
