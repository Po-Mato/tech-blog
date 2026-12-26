import {lerp,limit,TAU} from "../paint.js";
import {sample,smooth} from "./route.js";

const navy="#101f42",silver="#ffeacf",orange="#ff5623",red="#cb2912",yellow="#ffdc4d",ice="#e6fcff";
function silhouette(d,fill,outline,width){
  d.path([25,0,23,-4,13,-6,7,-25,[5,-28,-1,-27,-1,-23],-2,-7,-13,-4,-18,-11,-23,-10,-21,0,
    -23,10,-18,11,-13,4,-2,7,-1,23,[-1,27,5,28,7,25],13,6,23,4],fill,outline,width,true);
}
function half(d,t){
  d.shape(orange,12,-4,6,-24,[5,-27,-1,-26,-1,-22],-2,-4);
  d.shape(yellow,9,-14,8,-18,-1,-18,-1,-14);
  d.shape(navy,7,-22,6,-24,[5,-27,0,-26,-1,-22]);
  d.line(red,1.3,0,-19,0,-5);
  d.round(4,-13,12,5,2,navy);
  d.box(7,-13,7,5,orange);
  d.line(yellow,1.2,12,-12,12,-9);
  d.ellipse(16,-10.5,1.8,9.8,"#e4ffff75");
  d.line("#fff5d6ba",1.2,16,-10.5,16+Math.sin(t*39),-10.5-8*Math.cos(t*39));
  d.ellipse(16,-10.5,2,2,silver);
  d.shape(red,-12,0,-18,-10,-22,-9,-20,0);
  d.shape(yellow,-18,-10,-22,-9,-21,-6,-16,-6);
}
export function littlePlane(d,x,y,scale,rotation,t=0,guard=false){
  d.at(x+3*scale,y+8*scale,scale,rotation,()=>silhouette(d,"#00162f6b"));
  d.at(x,y,scale,rotation,()=>{
    if(guard){
      d.ellipse(0,0,31,31,"#41fff750",0,"#88fff6",1.6);
      d.ellipse(0,0,35,35,"transparent",0,"#80fff683",1.3);
    }
    silhouette(d,navy,ice,4);
    half(d,t);d.c.save();d.c.scale(1,-1);half(d,t+.04);d.c.restore();
    d.shape(d.linear(0,-6,0,6,yellow,orange,red),-21,-2,6,-6,[23,-7,25,-2,25,0],[25,4,21,7,6,6],-21,2);
    d.ellipse(12,0,7,5,navy);
    d.ellipse(14,0,4,4,"#46b9d2");
    d.ellipse(16,-1,1,2,whiteBlue);
    d.round(-16,-1.3,18,2.6,1.3,yellow);
    d.round(-21,-1.4,11,2.8,1.4,navy);
  });
}
const whiteBlue="#ccf9ff";
export function aircraftFrame(d,frame,r,seconds,progress,guard,rest=false){
  const t=rest?0:seconds;
  const active=progress!=null;
  const start=Math.min(.29,(frame.wide?54:39)/r.length);
  const u=active?smooth(progress):0;
  const where=active?lerp(start,1,u):start;
  const loc=sample(r,where);
  const arch=active?Math.sin(Math.PI*u):0;
  const size=(frame.wide?.98:.77)*(1+.22*arch);
  const y=loc.y+(active?0:2*Math.sin(t*3));
  if(active){
    for(let i=0;i<12;i++){
      const p=sample(r,Math.max(0,where-(i+1)*7/r.length));
      const fade=limit(1-i/12)*arch;
      if(fade<=0)continue;
      d.c.globalAlpha=fade*.88;
      d.ellipse(p.x,p.y,(3.1+i*.2)*size,(3+i*.2)*size,guard?"#63ecff":"#fff5de");
    }
    d.c.globalAlpha=1;
  }
  littlePlane(d,loc.x,y,size,loc.angle,t,guard);
}
export function radio(d,p,t,reduced){
  if(reduced)return;
  for(let i=0;i<2;i++){
    const f=(t*.64+i*.5)%1;
    d.c.save();d.c.globalAlpha=.68*(1-f);
    const r=35+f*20;
    d.ellipse(p.x,p.t+2,r,r*.42,"transparent",0,"#ffe65e",2);
    d.c.restore();
  }
  if(t%4<1.1){
    d.c.save();d.c.globalAlpha=.85*Math.sin(Math.PI*(t%4)/1.1);
    for(let i=0;i<4;i++)d.at(p.x+24,p.t-25,1,i*TAU/4,()=>d.shape(ice,-2,0,0,-7,2,0));
    d.c.restore();
  }
}
