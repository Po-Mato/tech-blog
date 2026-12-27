import {names,order,sum} from "./weather.js";

export const capacity=9,battery=4;
export const glow=value=>Number(value>=3)+Number(value>=6);
export const strength=grid=>grid.map(glow);
export const full=(grid,value)=>grid.reduce((n,v)=>n+(v>=value),0);
export const scoreOf=(a,b,c,wish)=>glow(a)+glow(b)+glow(c)+(wish>=0&&[a,b,c][wish]>=6?3:0);
// Direction, first outlet, battery support. Bounded actions double as a
// compact save / replay format. Numbers from the URL never index the DOM.
export const mode=(main,flip=false,boost=false)=>main+(flip?3:0)+(boost?6:0);
export function decode(n){
  const main=n%3,boost=n>=6,flip=n%6>=3;
  const second=(main+(flip?2:1))%3;
  return {id:n,main,second,residual:3-main-second,flip,boost};
}
export const word=n=>{
  const {main,second,residual,boost}=decode(n);
  return names[main]+" → "+names[second]+(boost?" · "+names[residual]+"에 축전지":"");
};
export const unitPower=(base,i)=>Math.floor(base/2)+(base%2===1&&i%2===0?1:0);
export function frame(row,base,i,rules){
  const source=unitPower(base,i);
  const power=source+row.windPower;
  const lead=Math.ceil(power*.6);
  const tail=power-lead;
  const options=[];
  const legal=[];
  for(let id=0;id<12;id++){
    const choice=decode(id);
    const {main,second,residual,boost,flip}=choice;
    const heat=[0,0,0];
    heat[main]=lead;heat[second]=tail;heat[residual]=boost?2:0;
    const flow=order.map(k=>heat[k]-row.demand[k]);
    const allowed=main!==row.off&&(!flip||rules.reverse)&&(!boost||rules.bank);
    const item={...choice,heat,flow,allowed};
    options.push(item);if(allowed)legal.push(item);
  }
  return {...row,index:i,source,power,lead,tail,options,legal,bank:rules.bank};
}
export const encode=(a,b,c,q)=>a+10*b+100*c+1000*q;
export function unpack(key){
  return {grid:[key%10,Math.floor(key/10)%10,Math.floor(key/100)%10],charge:Math.floor(key/1000)};
}
export const initial=stage=>({grid:stage.starting.slice(),charge:stage.rules.bank?stage.reserve:0});
export function permitted(row,state,id){
  const option=Number.isInteger(id)?row?.options[id]:null;
  return !!(option?.allowed&&(!option.boost||state.charge>=2));
}
export function advance(row,state,id){
  if(!permitted(row,state,id))return null;
  const option=row.options[id];
  const raw=order.map(i=>state.grid[i]+option.flow[i]);
  const loss=raw.map(h=>Math.max(0,1-h));
  const overflow=raw.map(h=>Math.max(0,h-capacity));
  const grid=raw.map(h=>Math.max(0,Math.min(h,capacity)));
  const debit=option.boost?2:0;
  const balance=state.charge-debit;
  const refund=row.bank?Math.min(battery-balance,sum(overflow)):0;
  const next={grid,charge:balance+refund};
  const failed=sum(loss)>0;
  const lights=strength(grid);
  const bonus=row.request>=0&&grid[row.request]>=6?3:0;
  const points=failed?0:sum(lights)+bonus;
  return {id,state,next,raw,loss,overflow,debit,refund,waste:sum(overflow)-refund,failed,lights,bonus,points};
}
export function play(stage,actions=[]){
  let state=initial(stage);
  const steps=[];
  let score=0,fail=false,waste=0,requests=0,spent=0;
  if(!Array.isArray(actions)||actions.length>stage.rows.length)return null;
  for(let i=0;i<actions.length;i++){
    if(fail)return null;
    const turn=advance(stage.rows[i],state,actions[i]);
    if(!turn)return null;
    steps.push(turn);state=turn.next;fail=turn.failed;
    score+=turn.points;waste+=turn.waste;spent+=turn.debit;
    if(!fail&&turn.bonus)requests++;
  }
  const index=steps.length;
  const done=!fail&&index===stage.rows.length;
  return {steps,state,score,fail,index,done,requests,waste,spent};
}
export function stars(score,max){
  if(!max)return 0;
  return score>=Math.ceil(max*.94)?3:score>=Math.ceil(max*.76)?2:1;
}
export const awards=max=>[0,Math.ceil(max*.76),Math.ceil(max*.94),max];
export const compact=actions=>actions.map(n=>n.toString(12)).join("");
export function parse(text,max=48){
  if(typeof text!=="string"||text.length>max||/[^0-9ab]/.test(text))return null;
  return text.split("").map(ch=>parseInt(ch,12));
}
