import {frame,encode,unpack,initial,scoreOf,capacity,battery} from "./circuit.js";
import {sum} from "./weather.js";

const states=(battery+1)*1000;
function table(){
  const best=new Int32Array(states);
  best.fill(-1);
  return {keys:new Uint16Array(states),best};
}
// Visits each reachable stock vector once per hour. A lower light count
// cannot catch up from an identical state. On ties, keep the path that
// discarded less energy, then the first choice in numerical order.
export function solve(stage,shift=0,state=initial(stage),trace=true){
  let current=table(),next=table(),length=1;
  const size=stage.rows.length;
  if(shift<0||shift>size||!Number.isInteger(shift))return null;
  const path=trace?new Uint16Array((size-shift)*states):null;
  const start=encode(...state.grid,state.charge);
  let visited=0,examined=0,peak=0;
  current.keys[0]=start;current.best[start]=0;
  for(let n=shift;n<size;n++){
    const row=stage.rows[n],offset=(n-shift)*states;
    let count=0;
    visited+=length;
    for(let i=0;i<length;i++){
      const k=current.keys[i],x=k%10,y=Math.floor(k/10)%10,z=Math.floor(k/100)%10,q=Math.floor(k/1000);
      const paid=current.best[k];
      current.best[k]=-1;
      for(const option of row.legal){
        if(option.boost&&q<2)continue;
        examined++;
        const a=x+option.flow[0],b=y+option.flow[1],c=z+option.flow[2];
        if(a<1||b<1||c<1)continue;
        const u=Math.min(capacity,a),v=Math.min(capacity,b),w=Math.min(capacity,c);
        const extra=a-u+b-v+c-w;
        const room=q-(option.boost?2:0);
        const bank=row.bank?Math.min(battery,room+extra):0;
        const wasted=extra-(bank-room);
        const id=encode(u,v,w,bank);
        const gain=trace?scoreOf(u,v,w,row.request):0;
        // More than 48 hours of the largest possible overflow fit below
        // 1024. The low bits are a secondary criterion, never extra lights.
        const rank=trace?paid+gain*1024-wasted:0;
        const before=next.best[id];
        if(before!==-1&&before>=rank)continue;
        if(before===-1)next.keys[count++]=id;
        next.best[id]=rank;
        if(path)path[offset+id]=k*12+option.id;
      }
    }
    if(!count)return null;
    [current,next]=[next,current];length=count;
    peak=Math.max(peak,count);
  }
  let score=-Infinity,id=0;
  for(let i=0;i<length;i++){
    const key=current.keys[i];
    if(current.best[key]>score){score=current.best[key];id=key}
  }
  const actions=[];
  const result={max:Math.ceil(score/1024),final:unpack(id),waste:Math.ceil(score/1024)*1024-score,
    actions,visited,examined,peak};
  if(path){
    for(let i=size-shift-1;i>=0;i--){
      const at=path[i*states+id];
      actions.unshift(at%12);id=Math.floor(at/12);
    }
  }
  return result;
}
export function connect(info,base){
  const rows=info.moments.map((m,i)=>frame(m,base,i,info.rules));
  return {...info,rows,base};
}
// Bound the generator by the largest cumulative shortfall. Then try
// every half-step in order, since rounding the splitter changes its arms.
export function lowerBound(info){
  const {starting,reserve,rules,moments}=info;
  let need=3-sum(starting)-(rules.bank?reserve:0);
  let base=6;
  for(let i=0;i<moments.length;i++){
    const m=moments[i];
    need+=m.total-m.windPower;
    while(Math.ceil(base*(i+1)/2)<need)base++;
  }
  return base;
}
export function rate(info){
  for(let base=lowerBound(info);base<=34;base++){
    const stage=connect(info,base);
    if(solve(stage,0,initial(stage),false))return base;
  }
  return null;
}
