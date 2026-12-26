import {missions,routeFor} from "./missions.js";
import {available} from "../chill.js";
import {visit} from "../expedition.js";
import {keyFor} from "./course.js";
import {packed,results} from "./simulation.js?v=5";

const STORE="coldmap.sky.26.v1";
const KEEP_FREE=40;
export const liveries=[
  {name:"귤빛 26호",count:0,body:"#fa5421",stripe:"#ffd463",accent:"#073958",glass:"#4fbdce",trail:"#ffef94"},
  {name:"빙하 탐사호",count:1,body:"#1cbad7",stripe:"#b8fff6",accent:"#222c87",glass:"#7989ff",trail:"#60f5ff"},
  {name:"노을 제비",count:4,body:"#ea324f",stripe:"#fffcef",accent:"#660f42",glass:"#5cb9d2",trail:"#ff96a6"},
  {name:"숲의 파수꾼",count:7,body:"#15af72",stripe:"#eaff56",accent:"#0b3c4f",glass:"#a8fdd7",trail:"#acff84"},
  {name:"별빛 순찰호",count:10,body:"#883cde",stripe:"#f394ff",accent:"#202755",glass:"#7ce7ff",trail:"#dd9cff"},
  {name:"황금 날개",count:12,body:"#ffb31c",stripe:"#fff6b3",accent:"#292941",glass:"#109caf",trail:"#ffdb57"}
];
export function emptyPilot(){
  return {sound:false,ghost:true,skin:0,flights:0,records:{},recent:[],stamps:{}};
}
const nonnegative=(n,limit=999999)=>Number.isSafeInteger(n)&&n>=0&&n<=limit;
const freeKey=/^s\.\d{2,3}\.(?:25|26)\.(?:[0-9]|1[0-9]|2[0-3])$/;
const stageKey=/^m\.(?:[0-9]|1[01])$/;
function safeResult(row){
  if(!row||!nonnegative(row.stars,3)||!nonnegative(row.score)||!nonnegative(row.center,50)||!nonnegative(row.caught,50))return null;
  if(!nonnegative(row.hits,90)||!nonnegative(row.chain,50)||!nonnegative(row.energy,100))return null;
  const trace=typeof row.trace==="string"&&row.trace.length%2===0&&/^[\u0041-\u00b9]{2,1400}$/.test(row.trace)?row.trace:"";
  return {stars:row.stars,score:row.score,trace,center:row.center,caught:row.caught,hits:row.hits,
    energy:row.energy,chain:row.chain};
}
const FULL_DAY=0xffffff;
function freeRoute(key){
  const [,id,day,hour]=key.split(".").map(Number);
  return {id,day:day===26?"now":"prev",hour};
}
function maskFor(s){
  return s.now.reduce((mask,row,h)=>available(row)?mask|(1<<h):mask,0);
}
export function parsePilot(raw,stations){
  const pilot=emptyPilot();
  if(typeof raw!=="string"||raw.length>300000)return pilot;
  try{
    const saved=JSON.parse(raw);
    const byId=stations?new Map(stations.map(s=>[s.id,s])):null;
    for(const [key,bits] of Object.entries(saved.stamps||{})){
      if(!/^[1-9]\d{1,2}$/.test(key)||!nonnegative(bits,FULL_DAY))continue;
      const s=byId?.get(+key);
      const valid=byId?(s?maskFor(s):0):FULL_DAY;
      if(bits&valid)pilot.stamps[key]=bits&valid;
    }
    pilot.sound=saved.sound===true;pilot.ghost=saved.ghost!==false;
    if(nonnegative(saved.flights))pilot.flights=saved.flights;
    for(const [key,value] of Object.entries(saved.records||{})){
      if(!stageKey.test(key)&&!freeKey.test(key))continue;
      const record=safeResult(value);
      if(!record)continue;
      if(byId&&freeKey.test(key)){
        const {id,day,hour}=freeRoute(key);
        if(!available(byId.get(id)?.[day][hour]))continue;
      }
      pilot.records[key]=record;
    }
    if(Array.isArray(saved.recent))pilot.recent=Array.from(new Set(saved.recent.filter(key=>typeof key==="string"&&freeKey.test(key)&&pilot.records[key]))).slice(0,KEEP_FREE);
    for(const k of Object.keys(pilot.records)){
      if(freeKey.test(k)&&!pilot.recent.includes(k)){delete pilot.records[k];continue}
      // Previous versions kept every campaign result and up to 40 free flights.
      if(pilot.records[k].stars>0)visit(pilot.stamps,stageKey.test(k)?routeFor(+k.slice(2)):freeRoute(k));
    }
    if(nonnegative(saved.skin,liveries.length-1)&&liveries[saved.skin].count<=progress(pilot).count)pilot.skin=saved.skin;
  }catch{return emptyPilot()}
  return pilot;
}
export function progress(pilot){
  const stars=missions.map((m,i)=>pilot.records["m."+i]?.stars||0);
  const first=stars.indexOf(0);
  return {count:stars.filter(Boolean).length,total:stars.reduce((a,b)=>a+b,0),
    next:first<0?0:first,stars};
}
// Keep a single in-memory book across flight and passport, even in private
// contexts where persistent storage cannot be accessed. A newly opened tab
// can add stamps without erasing successes from another tab.
const books=new WeakMap();
export function logbook(stations){
  if(stations&&books.has(stations))return books.get(stations);
  let data=emptyPilot(),stored=true,previous=null;
  try{previous=localStorage.getItem(STORE);data=parsePilot(previous,stations)}catch{stored=false}
  let savedFlights=data.flights;
  function refresh(){
    try{
      const raw=localStorage.getItem(STORE);
      if(!raw||raw===previous)return false;
      const other=parsePilot(raw,stations);
      for(const [id,bits] of Object.entries(other.stamps))data.stamps[id]=(data.stamps[id]||0)|bits;
      for(const [key,result] of Object.entries(other.records)){
        const old=data.records[key];
        const best=!old||result.score>old.score?result:old;
        data.records[key]={...best,stars:Math.max(old?.stars||0,result.stars)};
      }
      data.recent=[...new Set([...data.recent,...other.recent])];
      for(const key of data.recent.splice(KEEP_FREE))delete data.records[key];
      const pending=data.flights-savedFlights;
      savedFlights=Math.max(other.flights,savedFlights);
      data.flights=Math.min(999999,savedFlights+pending);
      previous=raw;return true;
    }catch{stored=false;return false}
  }
  function save(){
    try{
      refresh();
      const raw=JSON.stringify(data);
      localStorage.setItem(STORE,raw);
      savedFlights=data.flights;previous=raw;stored=true;
    }catch{stored=false}
    return stored;
  }
  const book={data,save,refresh,stored:()=>stored};
  if(stations)books.set(stations,book);
  return book;
}
export function recordFlight(pilot,run){
  if(run.status==="flying"||run.practice||run.demo||run.drill)return null;
  const key=keyFor(run.course),old=pilot.records[key];
  const {score,clear,stars}=results(run);
  const before=progress(pilot);
  const better=clear&&(!old||score>old.score);
  pilot.flights=Math.min(999999,pilot.flights+1);
  if(clear){
    if(better){
      pilot.records[key]={
        stars:Math.max(stars,old?.stars??0),score,trace:packed(run.trace),center:run.center,
        caught:run.caught,hits:run.hits,chain:run.bestChain,energy:Math.floor(run.energy)
      };
    }else if(stars>old.stars)old.stars=stars;
    if(run.course.quick){
      pilot.recent=[key,...pilot.recent.filter(k=>k!==key)];
      if(pilot.recent.length>KEEP_FREE)delete pilot.records[pilot.recent.pop()];
    }
  }
  const stamp=clear?visit(pilot.stamps,run.course.route):null;
  const after=progress(pilot);
  const unlock=before.count!==after.count?liveries.find(l=>l.count===after.count):null;
  return {before,after,better,unlock,stamp};
}
