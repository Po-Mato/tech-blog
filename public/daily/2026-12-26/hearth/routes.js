import {time} from "../model.js";
import {chapters,counterparts,config} from "./chapters.js";
import {clock,clockHour,dayNumber,moments,gaps} from "./weather.js";
import {parse,play,compact} from "./circuit.js";
import {connect,rate,solve} from "./dispatch.js";

export const grades=[
  ["warm","여유","한계보다 두 시간에 3만큼 더 받아요.",3],
  ["normal","보통","한계보다 두 시간에 1만큼 더 받아요.",1],
  ["limit","한계","완주가 가능한 최소 출력으로 도전해요.",0]
];
export const optionsTag=({id,start,count,grade="normal"})=>
  "s/"+id+"/"+dayNumber(start)+"/"+(start%24)+"/"+count+(grade==="normal"?"":"/"+grade);
export const address=tag=>"#hearth/"+tag;
export const sharePlan=(tag,actions)=>address(tag)+"/watch/"+compact(actions);
export function interval({start,count}){
  const end=start+count-1;
  return clock(start)+"–"+(dayNumber(start)!==dayNumber(end)?clock(end):time(end%24));
}
export function shortTime({start,count}){
  const end=start+count-1;
  return dayNumber(start)+"일 "+clockHour(start)+"–"+(dayNumber(start)===dayNumber(end)?"":dayNumber(end)+"일 ")+clockHour(end)+"시";
}
export const label=stage=>stage.number?stage.number+"장 · "+(stage.paired?"25일 · ":"")+stage.title:
  stage.station.name+" · "+stage.count+"시간 · "+stage.title;
export function select(stations,tag){
  if(typeof tag!=="string")return null;
  const pair=/^([1-9]|1[0-6])(\/25)?$/.exec(tag);
  if(pair)return (pair[2]?counterparts:chapters)[Number(pair[1])-1];
  const fields=/^s\/([1-9]\d{1,2})\/(25|26)\/(0|[1-9]|1\d|2[0-3])\/([4-9]|[1-4]\d)(?:\/(warm|limit))?$/.exec(tag);
  if(!fields)return null;
  const [,value,day,h,n,g="normal"]=fields;
  const id=+value,start=(+day-25)*24+Number(h),count=+n;
  if(start+count>48||!stations.some(s=>s.id===id))return null;
  const [,title,,extra]=grades.find(x=>x[0]===g);
  return {id,start,count,grade:g,extra,title,starting:[6,6,6],reserve:2,number:0,
    rules:config(16),tag};
}
export function target(stations,hash,home="1"){
  if(hash==="#hearth"||hash==="#hearth/")return {tag:home};
  const fields=hash.startsWith("#hearth/")?hash.slice(8).split("/watch/"):[];
  const [tag,encoded]=fields,choice=select(stations,tag);
  if(!choice||fields.length>2)return null;
  if(encoded===undefined)return {tag};
  const actions=parse(encoded);
  if(!actions||actions.length!==choice.count)return null;
  return {tag,actions};
}
function build(stations,choice){
  const {id,start,count,rules,number}=choice;
  const station=stations.find(s=>s.id===id);
  if(!station)return null;
  const list=moments(station,start,count,rules);
  if(!list)return null;
  const info={...choice,station,moments:list};
  const min=number?null:rate(info);
  if(!number&&min==null)return null;
  const stage=connect(info,number?choice.base:min+choice.extra);
  const result=solve(stage);
  if(!result)return null;
  const peak=list.reduce((i,m,j)=>m.feel<list[i].feel?j:i,0);
  const countMail=list.filter(r=>r.request>=0).length;
  return {...stage,min,peak,countMail,best:result,max:result.max,focus:choice.focus??peak};
}
// Cache only the bounded campaign and a handful of custom courses. Solver
// tables are discarded. The same inputs give the same puzzle for friends.
const cache=new WeakMap();
export function assemble(stations,tag){
  const choice=select(stations,tag);
  if(!choice)return null;
  if(!cache.has(stations))cache.set(stations,new Map());
  const set=cache.get(stations);
  if(set.has(tag)){
    const stage=set.get(tag);set.delete(tag);set.set(tag,stage);
    return stage;
  }
  const stage=build(stations,choice);
  if(stage){
    set.set(tag,stage);
    if(set.size>46)set.delete(set.keys().next().value);
  }
  return stage;
}
export function resolve(stations,hash,home="1"){
  const request=target(stations,hash,home);
  if(!request)return null;
  const stage=assemble(stations,request.tag);
  if(!stage)return null;
  const viewer=request.actions?play(stage,request.actions):null;
  if(request.actions&&!viewer?.done)return null;
  return {stage,actions:request.actions,viewer};
}
export function absent(stations,hash){
  const choice=select(stations,target(stations,hash)?.tag);
  if(!choice)return null;
  const {id,start,count}=choice,station=stations.find(s=>s.id===id);
  const missing=gaps(station,start,count);
  if(!missing.length)return null;
  return {choice,station,missing};
}
