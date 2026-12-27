import {clock,actual,moment,sum,names,order} from "./weather.js";
import {solve} from "./dispatch.js";
import {decode,word,advance,frame,initial} from "./circuit.js";

export const other=k=>k<24?k+24:k-24;
const tight=grid=>grid.indexOf(Math.min(...grid));
export const mostLoss=turn=>turn.loss.indexOf(Math.max(...turn.loss));
export const shortage=turn=>order.filter(i=>turn.loss[i]>0).map(i=>names[i]+" "+turn.loss[i]).join(" · ");
export function tip(stage,run){
  if(run.done)return null;
  if(!run.index)return {rewind:0,answer:stage.best};
  const at=i=>solve(stage,i,i?run.steps[i-1].next:initial(stage));
  const answer=run.fail?null:at(run.index);
  if(answer)return {rewind:0,answer};
  // Feasibility of a *played prefix* is monotone. If the last choice
  // cannot be salvaged, return the closest earlier playable position.
  let lo=0,hi=run.index,last=stage.best;
  while(lo+1<hi){
    const mid=(lo+hi)>>1,best=at(mid);
    if(best){last=best;lo=mid}else hi=mid;
  }
  return {rewind:run.index-lo,answer:last};
}
export function explain(stage,run,advice){
  const {rewind,answer}=advice;
  const i=run.index-rewind;
  const state=i?run.steps[i-1].next:initial(stage);
  const id=answer.actions[0];
  const row=stage.rows[i],after=advance(row,state,id);
  const sumBefore=run.steps.slice(0,i).reduce((n,t)=>n+t.points,0);
  const next=stage.rows[i+1],{main,second,residual,boost}=decode(id);
  const min=tight(after.next.grid);
  const cannotSkip=order.filter(k=>state.grid[k]<=row.demand[k]);
  const parts=[word(id)+" 순서로 보내 보세요."];
  if(boost&&state.grid[residual]<=row.demand[residual])parts.push(names[residual]+"도 지금 열이 필요해요. 축전지로 2를 채울 수 있어요.");
  else if(cannotSkip.length)parts.push(cannotSkip.map(j=>names[j]).join("·")+"에 지금 공급해야 불이 꺼지지 않아요.");
  else if(after.bonus)parts.push(names[row.request]+"의 부탁을 들어 불빛 3점을 더 받아요.");
  else if(next?.off===main||next?.off===second)parts.push("다음 시간은 "+names[next.off]+" 배관 점검이라 지금 모아 두면 좋아요.");
  else if(next&&next.request!==-1)parts.push("곧 "+names[next.request]+"에 ‘"+next.notice+"’ 부탁이 와요.");
  else if(after.refund)parts.push("남는 열 중 "+after.refund+"만큼 축전지를 채울 수 있어요.");
  else parts.push("이렇게 보내면 열이 가장 적은 곳도 "+after.next.grid[min]+"만큼 남아요.");
  const max=sumBefore+answer.max;
  return {id,max,step:i,rewind,parts,at:clock(row.k)};
}

export function paired(stage){
  const {station,rules,rows,base}=stage;
  const sameDay=rows[0].day===rows[rows.length-1].day;
  const match=rows.map((row,i)=>{
    const weather=actual(station,other(row.k));
    const alt=weather?frame(moment(weather,i,rules),base,i,rules):null;
    return {row,alt};
  });
  const pairs=match.filter(m=>m.alt!==null);
  let cold=0,load=0,wind=0,changed=0;
  for(const {row,alt} of pairs){
    cold+=row.feel-alt.feel;
    load+=row.total-alt.total;
    wind+=row.windPower-alt.windPower;
    changed+=Number(row.total!==alt.total||row.windPower!==alt.windPower||row.demand.some((v,i)=>v!==alt.demand[i]));
  }
  return {match,pairs,sameDay,load,wind,cold,changed,total:rows.length,
    canSimulate:sameDay&&pairs.length===rows.length};
}
export function compare(stage,actions){
  const data=paired(stage);
  if(!data.canSimulate)return data;
  let state=initial(stage),score=0,done=0,blocked=null;
  const steps=[];
  for(let i=0;i<actions.length;i++){
    const row=data.match[i].alt;
    const turn=advance(row,state,actions[i]);
    if(!turn){
      blocked={row,reason:"축전지에 열이 2만큼 남지 않아 같은 순서로 진행할 수 없어요."};
      break;
    }
    steps.push(turn);
    if(turn.failed){
      blocked={row,reason:shortage(turn)+" 부족으로 불이 꺼져요."};break;
    }
    state=turn.next;score+=turn.points;done++;
  }
  return {...data,done,blocked,score,steps};
}

// For shifts spanning midnight, compare true matched hours only, counting
// each once. Remove mail to avoid crediting a schedule change to weather.
export function overlap(stage){
  const seen=new Set(stage.rows.map(r=>r.k));
  let count=0,load=0,wind=0,feel=0;
  for(let h=0;h<24;h++){
    if(!seen.has(h)||!seen.has(h+24))continue;
    const a=moment(actual(stage.station,h),0,{}),b=moment(actual(stage.station,h+24),0,{});
    count++;load+=sum(b.demand)-sum(a.demand);
    wind+=b.windPower-a.windPower;feel+=b.feel-a.feel;
  }
  return {count,load,wind,feel};
}
