import {schedule} from "./energy.js";
import {advance,command,choices,evaluate,initial,leg,planner} from "./planner.js";
import {operations,chapterOf} from "./campaign.js";

export const dayNo=day=>day==="prev"?25:26;
export const otherDay=day=>day==="prev"?"now":"prev";
export const boardKey=(number,day)=>number+"/"+dayNo(day);
export const gameHash=(number,day)=>"#tower/"+boardKey(number,day);
export function readKey(key){
  if(typeof key!=="string")return null;
  const value=/^([1-9]|1[0-9]|2[0-4])\/(25|26)$/.exec(key);
  return value&&{number:+value[1],day:value[2]==="26"?"now":"prev"};
}
export function readHash(hash){
  return typeof hash==="string"&&hash.startsWith("#tower/")?readKey(hash.slice(7)):null;
}
export function createBoard(spec,stations,day="now"){
  const board=planner(schedule(spec,stations),day);
  // The reserve reflects how many of this day's plans are affordable.
  // The total, not the difficulty allowance, is used in day-to-day comparisons.
  const buffer=Math.min(spec.margin[day],board.worst-board.best);
  board.budget=board.best+buffer;
  board.silver=board.best+Math.floor(buffer/2);
  return board;
}
export function campaign(stations){
  const held=new Map();
  return (number,day="now")=>{
    if(!Number.isInteger(number)||!operations[number-1]||!["now","prev"].includes(day))return null;
    const key=boardKey(number,day);
    if(held.has(key))return held.get(key);
    const board=createBoard(operations[number-1],stations,day);
    if(held.size>=6)held.delete(held.keys().next().value);
    held.set(key,board);
    return board;
  };
}
export function grade(board,state){
  if(!state?.done||state.spent>board.budget)return 0;
  return state.spent===board.best?3:state.spent<=board.silver?2:1;
}
export function guide(board,plan){
  // If the path already costs too much, find the smallest number of steps
  // that must be undone to meet the limit. An optimum is always reachable at base.
  const prefixes=[initial(board)];
  for(const code of plan){
    const next=advance(board,prefixes.at(-1),code);
    if(!next)return null;
    prefixes.push(next);
  }
  const minimum=prefixes.at(-1).spent+board.solve(prefixes.at(-1)).best;
  let remove=0;
  for(let i=prefixes.length-1;i>=0;i--){
    const state=prefixes[i],{best,code}=board.solve(state);
    const total=state.spent+best;
    if(total<=board.budget)return {remove,code,total,minimum};
    remove++;
  }
  return null;
}
export function inspect(board,state,to,guard=false){
  const item=leg(board,state,to);
  if(!item)return null;
  const enabled=!!(state.packs&&item.saving&&guard);
  const code=command(to,enabled),next=advance(board,state,code);
  const cost=next.spent-state.spent;
  return {item,to,cost,enabled,code,remaining:board.budget-next.spent,refilled:board.refill===to};
}
export function suggestions(board,state){
  const options=choices(board,state);
  return options.map(to=>inspect(board,state,to));
}
export function compareDays(board,state,second){
  // Retain the exact order and shield activations, even if the shield
  // saves no energy under the other day's conditions.
  const plan=state.path.map(entry=>command(entry.to,entry.shield));
  const alternate=evaluate(second,plan);
  const now=board.day==="now"?state:alternate,prev=board.day==="prev"?state:alternate;
  const legs=now.path.map((current,i)=>({now:current,prev:prev.path[i],delta:current.cost-prev.path[i].cost}));
  const most=legs.reduce((a,b)=>a&&Math.abs(a.delta)>=Math.abs(b.delta)?a:b,null);
  return {now,prev,legs,most,delta:now.spent-prev.spent,alternate};
}
export function tally(records,day="now"){
  const levels=operations.map(o=>records[boardKey(o.number,day)]?.grade||0);
  const chapters=[0,0,0,0];
  let total=0,perfect=0,signals=0;
  for(const [i,value] of levels.entries()){
    signals+=value;
    if(value){total++;chapters[chapterOf(i+1)]++}
    if(value===3)perfect++;
  }
  return {levels,chapters,total,perfect,signals,next:levels.indexOf(0)+1||1};
}
