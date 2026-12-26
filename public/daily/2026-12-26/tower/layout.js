import {project} from "../model.js";

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const square=(x,y)=>x*x+y*y;

// Fit every stop's landmark, name and fare into the board. Most stops stay
// at their true location. Crowded stops first get a minimum-displacement
// assignment to grid cells, then slide back towards their anchors. The
// actual dot and a leader stay visible when the illustrated stop is moved.
function assign(anchors,cells){
  const n=anchors.length,all=(1<<n)-1;
  const costs=new Float64Array(all+1);
  costs.fill(Infinity);
  costs[0]=0;
  const path=Array(all+1);
  for(const cell of cells){
    const distances=anchors.map(p=>square(p.x-cell.x,p.y-cell.y));
    for(let mask=all-1;mask>=0;mask--){
      if(!Number.isFinite(costs[mask]))continue;
      for(let i=0;i<n;i++){
        if(mask&(1<<i))continue;
        const combined=mask|(1<<i),cost=costs[mask]+distances[i];
        if(cost>=costs[combined])continue;
        costs[combined]=cost;
        path[combined]={index:i,cell,previous:path[mask]};
      }
    }
  }
  const result=Array(n);
  for(let link=path[all];link;link=link.previous)result[link.index]=link.cell;
  return result;
}
function settle(anchors,placed,dx,dy,within){
  const {left,right,top,bottom}=within;
  const conflict=(a,b)=>Math.abs(a.x-b.x)<dx-.01&&Math.abs(a.y-b.y)<dy-.01;
  const clear=(p,i)=>!placed.some((b,j)=>i!==j&&conflict(p,b));
  for(let pass=0;pass<7;pass++){
    let changed=false;
    const order=anchors.map((p,i)=>({i,d:square(p.x-placed[i].x,p.y-placed[i].y)})).sort((a,b)=>b.d-a.d);
    for(const {i,d} of order){
      if(d<.1)continue;
      const goal=anchors[i];
      if(clear(goal,i)){placed[i]=goal;changed=true;continue}
      const xs=[goal.x,placed[i].x],ys=[goal.y,placed[i].y];
      for(const point of placed){
        xs.push(point.x-dx,point.x+dx);ys.push(point.y-dy,point.y+dy);
      }
      let best=d;
      for(const x of xs){
        if(x<left||x>right)continue;
        for(const y of ys){
          if(y<top||y>bottom)continue;
          const s=square(x-goal.x,y-goal.y);
          if(s>=best-.01||!clear({x,y},i))continue;
          placed[i]={x,y};best=s;changed=true;
        }
      }
    }
    if(!changed)break;
  }
  return placed;
}
export function positions(nodes,w,h){
  const wide=w>=575;
  const dx=Math.min(wide?122:101,Math.floor((w-12)/3));
  const dy=Math.min(wide?114:94,Math.floor((h-12)/3));
  const left=dx/2+6,right=w-left,top=dy/2+6,bottom=h-top;
  const coords=nodes.map(s=>project(s.lon,s.lat));
  const xs=coords.map(p=>p[0]),ys=coords.map(p=>p[1]);
  const x0=Math.min(...xs),y0=Math.min(...ys);
  const xRange=Math.max(...xs)-x0,yRange=Math.max(...ys)-y0;
  const sx=(right-left)/(xRange||.1),sy=(bottom-top)/(yRange||.1);
  const scaleX=Math.min(sx,sy*1.55,10);
  const scaleY=Math.min(sy,sx*1.4,11);
  const moveX=w/2-(x0+xRange/2)*scaleX,moveY=h/2-(y0+yRange/2)*scaleY;
  const anchors=coords.map(([x,y])=>({
    x:clamp(x*scaleX+moveX,left,right),y:clamp(y*scaleY+moveY,top,bottom)
  }));
  const nx=Math.floor((w-12)/dx),ny=Math.floor((h-12)/dy);
  const cells=Array.from({length:nx*ny},(_,k)=>({
    x:left+(right-left)*(k%nx)/(nx-1),
    y:top+(bottom-top)*Math.floor(k/nx)/(ny-1)
  }));
  const placed=settle(anchors,assign(anchors,cells),dx,dy,{left,right,top,bottom});
  const points=placed.map((p,i)=>({...p,
    a:anchors[i].x,b:anchors[i].y,t:p.y-2,index:i,id:nodes[i].id
  }));
  return {w,h,points,scaleX,scaleY,moveX,moveY,dx,dy,wide};
}
