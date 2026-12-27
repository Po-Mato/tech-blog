import {parseTrip,journey,stories} from "./journey.js";
import {rounded,measure,scoring,filters} from "./exposure.js";

export const albumKey="coldmap.aerial.26.v1";
const number=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
const packed=(n,width)=>n.toString(36).padStart(width,"0");
export function token(settings){
  const {index,u,x,y,zoom,frame,skin,filter}=rounded(settings);
  return "a"+index+frame+skin+filter+
    packed(Math.round(10000*(1+u)),3)+packed(Math.round((x+.42)*10000),3)+
    packed(Math.round((y+.31)*10000),3)+packed(zoom,2);
}
export function setting(code){
  if(!/^a[012][0-4][0-5][0-3][a-z0-9]{11}$/.test(code))return null;
  const read=(i,len=3)=>parseInt(code.slice(i,i+len),36);
  const u=read(5),x=read(8),y=read(11),zoom=read(14,2);
  if(!number(u,20000)||!number(x,8400)||!number(y,6200)||zoom<100||zoom>200)return null;
  const settings={index:+code[1],frame:+code[2],skin:+code[3],filter:+code[4],
    u:(u-10000)/10000,x:(x-4200)/10000,y:(y-3100)/10000,zoom};
  return token(settings)===code?settings:null;
}
export const routeLink=plan=>"#aerial/"+plan.tag;
export const viewLink=(plan,index)=>routeLink(plan)+(index?"/at/"+(index+1):"");
export const printLink=(plan,photo)=>routeLink(plan)+"/print/"+token(photo);
export const twinLink=(plan,index,photo)=>routeLink(plan)+"/twin/"+(photo?token(photo):index+1);
export function parseView(raw,stations){
  const [full,trip,mode,tail]=/^(#aerial(?:\/s\/\d{2,3}\/\d{2,3}\/(?:25|26)\/\d{1,2}|\/\d{1,2}\/(?:25|26)))(?:\/(at|print|twin)\/([a-z0-9]+))?$/.exec(raw)||[];
  const plan=full?parseTrip(trip,stations):null;
  if(!plan)return null;
  if(!mode)return {plan,index:0};
  if(mode==="at")return /^[1-3]$/.test(tail)?{plan,index:+tail-1}:null;
  const photo=setting(tail);
  if(mode==="twin"){
    const index=photo?.index??(/^[13]$/.test(tail)?+tail-1:-1);
    if(!plan.reverse||index!==0&&index!==2)return null;
    return photo?{plan,index,photo,twin:true}:{plan,index,twin:true};
  }
  return photo?{plan,index:photo.index,photo}:null;
}

const count=stories.length*3;
export function opened(alb,day){
  const frames=[];
  for(let i=0;i<stories.length;i++)for(let n=0;n<3;n++){
    const key=(i+1)+"/"+day;
    const photo=alb.photos[key]?.[n];
    if(photo?.grade)frames.push(photo);
  }
  return {count:frames.length,total:count,points:frames.reduce((n,p)=>n+p.score,0),
    gold:frames.filter(p=>p.grade===3).length,finished:frames.length===count};
}
export const remaining=(book,plan)=>[0,1,2].filter(n=>!book.photos[plan.tag]?.[n]);
export function score(world,settings){
  const data=rounded(settings),result=measure(world,data);
  return {settings:data,score:result.score,grade:result.grade};
}
function blank(){return {photos:{},recent:[]}}
function cache(tag,saved,stations){
  const plan=parseTrip("#aerial/"+tag,stations);
  if(!plan||plan.tag!==tag||!Array.isArray(saved)||saved.length!==3)return null;
  const world=scoring(plan);
  const photos=saved.map((raw,i)=>{
    const settings=typeof raw==="string"?setting(raw):null;
    if(!settings||settings.index!==i)return null;
    const photo=score(world,settings);
    return photo.grade?photo:null;
  });
  return photos.some(Boolean)?photos:null;
}
const keep=24;
export function decodeAlbum(raw,stations){
  if(typeof raw!=="string"||raw.length>32000)return blank();
  try{
    const {rows,version}=JSON.parse(raw);
    if(version!==1||!Array.isArray(rows)||rows.length>stories.length*2+keep)return blank();
    const data=blank();
    for(const row of rows){
      if(!Array.isArray(row)||row.length!==2||typeof row[0]!=="string")continue;
      const [tag,list]=row;
      if(tag.length>22||Object.hasOwn(data.photos,tag))continue;
      const next=cache(tag,list,stations);
      if(!next)continue;
      if(tag.startsWith("s/")){
        if(data.recent.length===keep)continue;
        data.recent.push(tag);
      }
      data.photos[tag]=next;
    }
    return data;
  }catch{return blank()}
}
export function encodeAlbum(data){
  const ordered=[...Object.keys(data.photos).filter(tag=>!tag.startsWith("s/")),...data.recent];
  const rows=ordered.map(tag=>[tag,data.photos[tag].map(photo=>photo?token(photo.settings):null)]);
  return JSON.stringify({version:1,rows});
}

// Save only numeric choices. Neither pictures nor coordinates from the
// device are read. A shared print is a preview and cannot unlock progress.
export function album(stations,storage=()=>globalThis.localStorage){
  const data=blank();
  let persistent=true,previous=null;
  const merge=(key,list)=>{
    const row=data.photos[key]??=[null,null,null];
    for(const [i,item] of list.entries())if(item&&(!row[i]||item.score>row[i].score))row[i]=item;
  };
  function trim(){
    for(const old of data.recent.splice(keep))delete data.photos[old];
  }
  function refresh(){
    try{
      const raw=storage().getItem(albumKey);
      if(raw===previous)return;
      const remote=decodeAlbum(raw,stations);
      for(const [key,row] of Object.entries(remote.photos))merge(key,row);
      data.recent=[...new Set([...remote.recent,...data.recent])];trim();
      previous=raw;
    }catch{persistent=false}
  }
  function store(plan,settings){
    const item=score(scoring(plan),settings);
    if(!item.grade||!filters[settings.filter])return false;
    refresh();
    const key=plan.tag;
    const list=data.photos[key]??=[null,null,null];
    const last=list[settings.index];
    if(last&&item.score<last.score)return false;
    list[settings.index]=item;
    if(plan.index<0){
      data.recent=[key,...data.recent.filter(k=>k!==key)];
      trim();
    }
    try{
      const raw=encodeAlbum(data);
      storage().setItem(albumKey,raw);previous=raw;persistent=true;
    }catch{persistent=false}
    return true;
  }
  refresh();
  return {data,refresh,store,persistent:()=>persistent};
}
export function adjacent(stations,plan,step=1){
  const n=stories.length,index=plan.index<0?(step>=0?0:n-1):(plan.index+n+step)%n;
  return journey(stations,{day:plan.day,index});
}
