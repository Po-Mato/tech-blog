import {random} from "../paint.js";
import {snow,red,gold,ice,dark,white,trim,orange,turn,assembly} from "./block.js";

import {position,circuit} from "./track.js";
function outline(a,b,r,h,n=10){
  const rows=[];
  for(const [i,[x,z]] of [[1,1],[-1,1],[-1,-1],[1,-1]].entries()){
    for(let j=0;j<=n;j++){
      const t=(i+j/n)*turn;
      rows.push([x*(a-r)+Math.cos(t)*r,h,z*(b-r)+Math.sin(t)*r]);
    }
  }
  return rows;
}
function band(g,ink,first,second){
  for(let i=0;i<first.length;i++){
    const j=(i+1)%first.length;
    g.quad(ink,first[i],first[j],second[j],second[i]);
  }
}
function cap(g,ink,row){
  const center=row.reduce((p,q)=>p.map((v,i)=>v+q[i]/row.length),[0,0,0]);
  for(let i=0;i<row.length;i++)g.triangle(ink,center,row[(i+1)%row.length],row[i]);
}
function shelf(g,ink,outer,inner,y){
  const loop=t=>outline(14.62+t,9.78+t,3.5+t,y);
  band(g,ink,loop(inner),loop(outer));
}
export function base(root){
  const {b:g,lit,dim,finish}=assembly(root);
  const rand=random(214121);
  const layers=[
    [0,-.49],[-.13,-.29,"#f9ffff"],[-.17,-.12,"#e5f4ff"],
    [-.11,.055,"#d4eaff"],[.04,.13,"#bdd8f6"],[.174,.13,"#829dc9"],
    [.25,.04,"#436689"],[.30,.04,"#243c64"],[.36,.11,"#afecff",1],
    [.43,.11,"#183b68"],[.49,.02,"#415980"],[.55,.01,"#2b4a7a"],
    [1.24,-.25,"#254875"],[1.36,-.49,"#18365c"],[1.56,-.55,"#096e9c"],
    [1.68,-.63,"#78c5e8"],[1.8,-.76,"#1f4c80"],
    [2.51,-1.35,"#113765"],[2.59,-1.5,"#082b54"]
  ];
  let last;
  for(const [d,spread,c,bright] of layers){
    const pts=outline(16.31+spread,11.51+spread,4.3+spread,-d);
    if(!last)cap(g,snow,pts);
    else band(bright?lit:g,c,last,pts);
    last=pts;
  }
  cap(g,dark,last);
  for(let i=0;i<140;i++){
    const p=position((i+.11)*circuit/140),[nx,nz]=p.n;
    const size=rand()*.42+.28,u=rand();
    const ink=["#96ddff","#56afd1","#66d7fa","#3977b2","#c2eaff","#ecffff"][Math.floor(rand()*6)];
    g.rock(ink,[p.x+nx*1.22,-1.45-rand()*.32,p.z+nz*1.22],[size,size*(1.12+2.46*u),size*.96],[nz*.26,p.yaw+rand()*.62,-nx*.26]);
    if(i%4===0)dim.box(i%12===0?gold:ice,[p.x+nx*1.585,-.94,p.z+nz*1.585],[.12,.12,1.37],[0,p.yaw,0]);
  }
  const rings=[[.72,"#b6cbe0"],[.58,"#858ea7"],[.35,"#354c69"]];
  for(const [i,[r,c]] of rings.entries())shelf(g,c,r,-r,.012+i*.009);
  for(let i=0;i<169;i++){
    const {x,z,yaw}=position(circuit*i/169);
    g.box("#938880",[x,.055,z],[.82,.075,.147],[0,yaw,0]);
  }
  for(const r of [-.24,.24])shelf(g,"#c5dbec",r+.049,r-.049,.094);
  for(let i=0;i<38;i++){
    const {x,z,yaw,n:[dx,dz]}=position(circuit*i/38);
    g.box(dark,[x+.91*dx,.15,z+.91*dz],[.29,.3,.28],[0,yaw,0]);
    lit.box(i%2?white:orange,[x+.91*dx,.32,z+.91*dz],[.24,.12,.24],[0,yaw,0]);
  }
  // A toy runway. Deck numbers are the calendar date.
  const oval=(a,b,r,y,z)=>outline(a,b,r,y).map(([x,h,v])=>[x,h,v+z]);
  for(const [i,[size,c]] of [[.26,"#aecce4"],[.14,"#eef9ff"],[.04,"#637e99"],[0,"#3d5878"]].entries()){
    cap(g,c,oval(12.1+size,2.17+size,1.06+size,.012+.015*i,5.34));
  }
  for(let j=0;j<2;j++){
    const side=2*j-1;
    if(side<0)for(let i=0;i<=22;i++){
      const x=i-11;
      lit.box(i%3?ice:gold,[x,.122,5.34+2.25*side],[.16,.12,.127]);
    }
    g.box(white,[0,.071,5.34+side*1.86],[22.3,.024,.07]);
    for(let i=0;i<6;i++)g.box(white,[10.64*side,.078,4.05+i*.516],[1.42,.02,.22]);
    for(let i=0;i<3;i++)g.box(white,[9.22*side,.078,4.36+i*.98],[.62,.017,.14]);
    for(let i=0;i<8;i++)g.box(white,[(.65+1.08*i)*side,.074,5.34],[.57,.015,.1]);
  }
  for(const [x,mask] of [[5.62,"abged"],[7.01,"afgecd"]]){
    const y=5.33;
    for(const [key,dx,dz] of [["a",0,-.94],["g",0,0],["d",0,.94],["b",.49,-.47],["c",.49,.47],["e",-.49,.47],["f",-.49,-.47]]){
      if(mask.includes(key))g.box("#f7fcff",[x+dx,.099,y+dz],dx?[.18,.022,.94]:[1.14,.022,.18]);
    }
  }
  g.box(red,[12.29,.14,5.35],[.12,.17,.98]);
  g.box(white,[-9,.076,1.7],[6.36,.114,3.4]);
  g.box(trim,[-9,.135,1.72],[6.22,.027,3.4]);
  return finish();
}
