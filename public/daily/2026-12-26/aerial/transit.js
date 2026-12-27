import * as T from "../flight/engine.js";
import {Batch,glow,enamel,turn} from "../flight/geometry.js";
import {lengthOf} from "./exposure.js";

const red="#ea3526",gold="#ffb332",navy="#162d52",steel="#546984",pale="#f6f1de";
const stripe="#ffc448",lamp="#fff199",teal="#008492";

function gondola(color){
  const g=new Batch(),l=new Batch(),car=new T.Group();
  g.rod(navy,[0,0,0],[0,-1.18,0],.079,6);
  g.box(steel,[0,0,0],[.55,.17,.21]);
  g.box(navy,[0,-2.17,0],[2.08,1.84,1.68]);
  g.box(color,[0,-2.85,0],[2.18,.78,1.79]);
  g.box(pale,[0,-2.56,0],[2.21,.13,1.82]);
  for(const side of [-1,1]){
    for(const x of [-.47,.47]){
      l.box("#ffdd8a",[x,-2.02,side*.855],[.78,.70,.056]);
      g.box(steel,[x,-1.739,side*.881],[.8,.13,.056]);
    }
    g.box(color,[0,-2.07,side*.873],[.12,1.47,.06]);
    l.box("#ffe8af",[side*1.058,-2.01,0],[.064,.70,1.4]);
    for(const b of [-1,1])g.box(color,[side*.98,-1.85,.787*b],[.135,1.45,.156]);
  }
  g.box(color,[0,-1.42,0],[2.26,.32,1.86]);
  g.box(pale,[0,-1.22,0],[2.20,.14,1.81]);
  g.box(navy,[0,-3.21,0],[1.87,.21,1.64]);
  car.add(g.mesh(enamel()),l.mesh(glow()));return car;
}
function lift(line,root,g,l,animate){
  const {span,point,land,bearing}=line;
  for(let j=0;j<4;j++){
    const x=j*24-span,top=point(x);
    const bottom=land(x);
    g.frame([top[0],bottom,top[2]],bearing(x));l.frame(g.pivot,bearing(x));
    const h=top[1]-bottom;
    g.cyl(navy,[0,h/2-.4,0],.16,.44,h+.78,null,7);
    g.box(steel,[0,h-.42,0],[.42,.38,3.4]);
    g.box(pale,[0,h-.2,0],[.39,.11,3.29]);
    for(const side of [-1,1]){
      g.rod(steel,[0,h-1.8,0],[0,h-.4,side*1.52],.106,5);
      g.cyl(navy,[0,h-.184,side*1.18],.19,.19,.36,[turn,0,0],7);
    }
    if(j===0||j===3){
      g.box(steel,[0,h-4.61,0],[4.58,1.44,4.96]);
      g.box(red,[0,h+.33,0],[4.71,.84,5.12]);
      for(const side of [-1,1])for(const sign of [-1,1]){
        g.box(pale,[side*2,h-2,sign*2.22],[.265,4,.33]);
        l.box(lamp,[side*2.33,h+.2,sign*1.56],[.11,.32,.84]);
      }
      g.box(pale,[0,h+.87,0],[4.65,.26,5.06]);
    }
  }
  g.frame();l.frame();
  for(const sign of [-1,1]){
    const side=sign*1.24;
    for(let i=-span;i<span;i+=1.5)g.rod(navy,point(i,side),point(i+1.5,side),.059,4);
    for(let j=0;j<(sign>0?2:3);j++){
      const car=gondola([red,teal,gold][(j+(sign===1?0:2))%3]);root.add(car);
      animate.push(t=>{
        const x=(sign>0?-12:-24)+24*j+sign*(t-6)*1.60;
        car.position.fromArray(point(x,side));
        car.rotation.set(0,bearing(x),.032*Math.cos(t*2.26+j*3.1),"YXZ");
      });
    }
  }
}

function carriage(i){
  const g=new Batch(),l=new Batch(),cart=new T.Group();
  const end=i===0||i===4,sign=i===0?1:-1;
  const color=i===2?red:i%2===1?teal:navy;
  g.box(navy,[0,.43,0],[3.67,.51,1.23]);
  g.box(color,[0,.92,0],[3.27,.78,1.5]);
  g.box(pale,[0,1.41,0],[3.27,.87,1.49]);
  g.box("#cfdddf",[0,1.9,0],[3.21,.19,1.45]);
  g.box(color,[0,2.04,0],[1.38,.15,1.01]);
  for(const side of [-1,1]){
    g.box(stripe,[0,.87,.76*side],[3.27,.145,.039]);
    for(let k=-2;k<=2;k++){
      g.box(navy,[k*.608,1.4,.754*side],[.50,.497,.025]);
      l.box(end&&k*sign===2?"#94e6ff":lamp,[k*.608,1.38,.77*side],[.412,.382,.033]);
    }
    for(const x of [-1,1])g.cyl(steel,[x,.29,side*.48],.265,.265,.14,[turn,0,0],7);
  }
  if(end){
    g.box(red,[1.62*sign,1.04,0],[.31,.88,1.49]);
    g.box(navy,[1.67*sign,1.54,0],[.19,.45,1.42],[0,0,sign*.21]);
    for(const side of [-1,1])l.box(i===0?"#fff5a4":"#ff7361",[sign*1.785,.917,side*.45],[.061,.18,.27]);
  }
  cart.add(g.mesh(enamel()),l.mesh(glow()));return cart;
}

function rail(world,line,root,g,l,animate){
  const {span,point,land,bearing,slope}=line;
  const tracks=[];
  g.frame();l.frame();
  const block=(a,b,c,d,color)=>g.quad(color,a,b,c,d);
  for(let i=-span;i<span;i++){
    const r=i+1;
    block(point(i,1),point(r,1),point(r,-1),point(i,-1),steel);
    for(const sign of [-1,1]){
      const s=sign;
      block(point(i,s),point(r,s),point(r,s,-.42),point(i,s,-.42),pale);
      block(point(i,s,-.38),point(r,s,-.38),point(r,s,-.58),point(i,s,-.58),red);
      g.rod(navy,point(i,s*.49,.05),point(r,s*.49,.05),.078,5);
      g.rod(pale,point(i,s,.37),point(r,s,.37),.045,4);
      if(i%2===0)g.rod(navy,point(i,s,.37),point(i,s,0),.058,4);
    }
    g.rod("#baa391",point(i,.73,.04),point(i,-.73,.04),.081,4);
    if(i%5===0){
      const [x,y,z]=point(i);
      const from=land(i)-.81;
      g.rod(steel,[x,from,z],[x,y-.23,z],.35,8,.24);
      for(const s of [-1,1])g.rod(steel,[x,y-1.68,z],point(i+s*1.73,0,-.43),.115,5);
      l.box(lamp,point(i,1,.41),[.16,.16,.16]);
    }
  }
  // Integrate arc length along the miniature so the entire consist
  // follows a curve at one speed with constant spacing between carriages.
  let distance=0;
  for(let i=-span;i<=span;i+=.25){
    const p=point(i);
    if(tracks.length){
      const {u}=tracks.at(-1);
      distance+=Math.hypot(p[0]-u[0],p[1]-u[1],p[2]-u[2]);
    }
    tracks.push({d:distance,u:p,x:i});
  }
  const middle=tracks[span*4].d;
  const xFor=s=>{
    let lo=0,hi=tracks.length-1;
    while(hi-lo>1){
      const m=lo+hi>>1;
      if(tracks[m].d<s)lo=m;else hi=m;
    }
    const a=tracks[lo],b=tracks[hi];
    return a.x+(s-a.d)/(b.d-a.d)*(b.x-a.x);
  };
  const seconds=lengthOf(world.shots[1],world.plan);
  for(let i=0;i<5;i++){
    const car=carriage(i);
    root.add(car);
    animate.push(t=>{
      const x=xFor(middle+(t-seconds*.5)*5.12+(2-i)*3.59);
      car.position.fromArray(point(x,0,.05));
      car.rotation.set(0,bearing(x),slope(x),"YXZ");
    });
  }
}
export function transit(world,root,g,l,animate){
  const line=world.passage;
  if(!line)return;
  if(line.kind==="lift")lift(line,root,g,l,animate);
  else rail(world,line,root,g,l,animate);
}
