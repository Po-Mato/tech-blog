// A plan is at most nine numbers. 0 is the base, 1..8 are stops. Adding
// ten means deploy the shield. Never trust a total read from storage or a link.
export const destination=code=>code%10;
export const shielded=code=>code>=10;
export const command=(index,shield)=>index+(shield?10:0);
export const initial=board=>({at:0,mask:0,step:0,packs:board.packs,spent:0});
export const visited=(state,index)=>!!(state.mask&(1<<index));

function table(board,day){
  const {n,start,reserved,fare,due}=board;
  // Restrict exact-time check-ins both ways. A reserved station cannot be
  // visited early and its turn cannot be spent on a different destination.
  return Array.from({length:n},(_,step)=>{
    const next=step+1;
    return board.nodes.map((_,from)=>board.nodes.map((_,to)=>{
      if(from===to||(!from&&step!==0)||(from&&step===0))return null;
      if(next===n?to!==0:!to||reserved[next]&&reserved[next]!==to||due[to]&&due[to]!==start+next)return null;
      return fare(day,from,to,start+next);
    }));
  });
}
export function leg(board,state,to){
  if(visited(state,to)||state.step>=board.n)return null;
  return board.grid[state.step]?.[state.at]?.[to]??null;
}
export function choices(board,state){
  const result=[];
  for(let to=0;to<board.n;to++)if(leg(board,state,to))result.push(to);
  return result;
}
export function advance(board,state,code){
  if(!Number.isInteger(code)||code<0||code>=20)return null;
  const to=destination(code),shield=shielded(code),item=leg(board,state,to);
  if(!item||shield&&state.packs===0)return null;
  const packs=to===board.refill?1:state.packs-Number(shield);
  return {step:state.step+1,at:to,mask:state.mask|(1<<to),packs,spent:state.spent+(shield?item.guarded:item.cost)};
}
export function evaluate(board,plan){
  if(!Array.isArray(plan)||plan.length>board.n)return null;
  let state=initial(board);
  const path=[];
  for(const code of plan){
    const after=advance(board,state,code);
    if(!after)return null;
    const item=leg(board,state,after.at);
    path.push({from:state.at,to:after.at,hour:board.start+after.step,item,shield:shielded(code),
      cost:after.spent-state.spent,refilled:board.refill===after.at,packs:after.packs});
    state=after;
  }
  return {...state,path,done:state.step===board.n};
}

// The exact remaining cost depends only on the stations visited, last
// station and number of unused shields. The hour follows from the visited set.
export function planner(schedule,day="now"){
  const board={...schedule,day,grid:table(schedule,day)};
  const cache=new Map();
  const done={best:0,worst:0,code:null};
  function solve(state){
    if(state.step===board.n)return done;
    const key=(state.mask*10+state.at)*3+state.packs;
    if(cache.has(key))return cache.get(key);
    let best=Infinity,worst=0,code=null;
    const options=choices(board,state);
    for(const to of options){
      const item=leg(board,state,to);
      const count=state.packs&&item.saving?2:1;
      for(let shield=0;shield<count;shield++){
        const move=command(to,shield);
        const after=advance(board,state,move);
        const tail=solve(after),spent=after.spent-state.spent;
        if(tail.best+spent<best){
          best=tail.best+spent;
          code=move;
        }
        worst=Math.max(worst,tail.worst+spent);
      }
    }
    if(code==null)throw new Error("Unreachable board");
    const answer={best,worst,code};
    cache.set(key,answer);
    return answer;
  }
  function finish(start=initial(board)){
    let current=start;
    const codes=[];
    while(current.step<board.n){
      const {code}=solve(current);
      codes.push(code);
      current=advance(board,current,code);
    }
    return codes;
  }
  const {best,worst}=solve(initial(board));
  return Object.assign(board,{best,worst,solve,finish});
}
