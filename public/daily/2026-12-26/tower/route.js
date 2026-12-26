import {limit} from "../paint.js";

// Quadratic paths take the shortest bend that keeps the moving plane
// clear of other bases, station names and the map edge.
export function sample(r,t){
  const s=1-t;
  return {
    x:s*s*r.x+2*t*s*r.mx+t*t*r.ex,
    y:s*s*r.y+2*t*s*r.my+t*t*r.ey,
    angle:Math.atan2(s*(r.my-r.y)+t*(r.ey-r.my),s*(r.mx-r.x)+t*(r.ex-r.mx))
  };
}
export function curve(frame,from,to){
  const {w,h,points,dx,dy}=frame;
  const a=points[from],b=points[to];
  const x=a.x,y=a.t-13,ex=b.x,ey=b.t-13;
  const length=Math.hypot(x-ex,y-ey);
  const size=limit(length*.27,32,95);
  let route,minimum=Infinity;
  const bends=[1,-1,.43,-.43,1.65,-1.65,2.25,-2.25,0];
  if(length<185)bends.push(3,-3,3.6,-3.6,4.4,-4.4,5,-5);
  for(const factor of bends){
    const offset=factor*size;
    const mx=(x+ex)/2-(ey-y)*offset/length;
    const my=(y+ey)/2+(ex-x)*offset/length;
    let cost=(Math.abs(factor)-1)**2+limit((my-y)/length,-1,1)*.08;
    const candidate={x,y,ex,ey,mx,my,length};
    for(let j=1;j<20;j++){
      const at=sample(candidate,j/20);
      const edge=Math.min(at.x,w-at.x,at.y,h-at.y);
      if(edge<21)cost+=(21-edge)*5;
      for(const p of points){
        if(p===a||p===b){
          const lx=Math.abs(at.x-p.x)/(dx*.58),ly=Math.abs(at.y-(p.y+dy*.295))/(dy*.235);
          if(lx<1&&ly<1)cost+=19*(1-Math.max(lx,ly));
          continue;
        }
        const gap=Math.hypot((at.x-p.x)/(dx*.62),(at.y-p.y)/(dy*.62));
        if(gap<1)cost+=20*(1-gap);
      }
    }
    if(cost<minimum){minimum=cost;route=candidate}
  }
  return route;
}
export function arc(d,r,active){
  const {c}=d;
  const line=(color,width)=>d.line(color,width,r.x,r.y,[r.mx,r.my,r.ex,r.ey]);
  c.save();c.lineCap="round";
  line(active?"#001e4cc4":"#0b2245a3",active?5.8:4);
  if(active){
    c.setLineDash([7,6]);
    line("#ffe659",3.2);c.setLineDash([]);
  }else line("#61eac2",1.9);
  const marker=sample(r,active?.61:.52);
  if(r.length>125)d.at(marker.x,marker.y,active?1.12:.84,marker.angle,()=>{
    d.path([-5,-6,8,0,-5,6,-2,0],active?"#ffeb65":"#6dffd7","#113051",1.4,true);
  });
  c.restore();
}
export function flightTime(r){
  return Math.round(460+Math.min(610,r.length*.96));
}
export const smooth=t=>t*t*(3-2*t);
