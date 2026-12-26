import {advance,command,destination,initial,leg,shielded} from "./planner.js";

// Hold the order constant and choose only the shield timing. A route that
// crosses a charging stop may use a shield on arrival and again afterwards.
export function priceOrder(board,order){
  if(!Array.isArray(order)||order.length!==board.n)return null;
  let best=null;
  const plan=[];
  function walk(state){
    if(state.step===order.length){
      if(!best||state.spent<best.spent)best={plan:[...plan],spent:state.spent};
      return;
    }
    const to=order[state.step];
    if(!Number.isInteger(to)||to<0||to>=board.n)return;
    const item=leg(board,state,to);
    if(!item)return;
    for(let use=0;use<=Number(state.packs>0&&item.saving>0);use++){
      const code=command(to,use);
      plan.push(code);walk(advance(board,state,code));plan.pop();
    }
  }
  walk(initial(board));
  return best;
}
export function crossroads(board,other){
  const now=board.day==="now"?board:other,prev=board.day==="prev"?board:other;
  const a=prev.finish().map(destination),b=now.finish().map(destination);
  const index=a.findIndex((v,i)=>v!==b[i]);
  if(index<0)return null;
  const paths=[a,b].map(order=>({order,prev:priceOrder(prev,order),now:priceOrder(now,order)}));
  return {paths,index,from:index?a[index-1]:0,hour:board.start+index};
}

// Cost sacrificed at one decision relative to the best completion from that
// exact prefix. The amounts telescope to total spent minus the global minimum.
export function whereLost(board,trace){
  let state=initial(board);
  const losses=[];
  for(const [i,v] of trace.path.entries()){
    const code=command(v.to,v.shield),after=advance(board,state,code);
    const prior=board.solve(state),remaining=board.solve(after);
    const extra=v.cost+remaining.best-prior.best;
    if(extra>0){
      const chosen=destination(prior.code);
      losses.push({index:i,extra,from:v.from,to:v.to,suggested:chosen,shield:shielded(prior.code),
        hour:v.hour,untilBase:prior.best,minimum:state.spent+prior.best});
    }
    state=after;
  }
  return losses;
}
