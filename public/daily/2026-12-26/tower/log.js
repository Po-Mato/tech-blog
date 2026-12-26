import {boardKey,grade,readKey,tally} from "./game.js";
import {evaluate} from "./planner.js";

export const STORAGE="coldmap.tower.26.v1";
function fresh(){
  return {sound:false,last:null,plans:{},records:{}};
}
function putBest(data,key,board,plan,state){
  const rating=grade(board,state);
  if(!rating||data.records[key]?.spent<=state.spent)return false;
  data.records[key]={spent:state.spent,grade:rating,plan:[...plan]};
  return true;
}
export function recover(raw,getBoard){
  const data=fresh();
  if(!raw||raw.length>60000)return data;
  let saved;
  try{saved=JSON.parse(raw)}catch{return data}
  data.sound=saved?.sound===true;
  for(const field of ["plans","records"]){
    const group=saved?.[field];
    if(!group||typeof group!=="object"||Array.isArray(group))continue;
    for(const [key,value] of Object.entries(group)){
      const config=readKey(key);
      if(!config)continue;
      const board=getBoard(config.number,config.day),plan=field==="plans"?value:value?.plan;
      const state=evaluate(board,plan);
      if(!state||!plan.length)continue;
      if(field==="plans")data.plans[key]=plan;
      putBest(data,key,board,plan,state);
    }
  }
  if(readKey(saved?.last)&&data.plans[saved.last])data.last=saved.last;
  return data;
}
export function createLog(getBoard,storage=()=>globalThis.localStorage){
  const data=fresh();
  let previous=null,stored=true;
  function refresh(){
    try{
      const raw=storage().getItem(STORAGE);
      if(raw===previous)return false;
      const check=recover(raw,getBoard);
      // Another tab may finish an operation while this tab is viewing it.
      // The most efficient completed plan survives. Its cost is recomputed.
      for(const [key,best] of Object.entries(data.records)){
        if(!check.records[key]||check.records[key].spent>best.spent)check.records[key]=best;
      }
      Object.assign(data,check);
      previous=raw;
      return true;
    }catch{stored=false;return false}
  }
  function save(){
    try{
      const raw=JSON.stringify(data);
      storage().setItem(STORAGE,raw);previous=raw;stored=true;
    }catch{stored=false}
  }
  function record(board,plan){
    const state=evaluate(board,plan);
    if(!state)return null;
    refresh();
    const key=boardKey(board.spec.number,board.day);
    const before=tally(data.records,board.day);
    if(plan.length){
      data.plans[key]=[...plan];
      data.last=key;
    }else{
      delete data.plans[key];
      if(data.last===key)data.last=null;
    }
    const better=putBest(data,key,board,plan,state);
    const after=tally(data.records,board.day);
    save();
    return {better,state,before,after};
  }
  function sound(enabled){
    refresh();data.sound=!!enabled;save();
  }
  refresh();
  return {data,record,sound,refresh,stored:()=>stored};
}
