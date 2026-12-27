import {turn} from "../flight/geometry.js";

const white="#f2f6ff",blue="#517593",red="#df493d",orange="#fc932a",steel="#293859";
const shingles=["#bf393b","#d35824","#195176","#278083","#663858","#574390"];
const boards=["#ffcf84","#fc8750","#fcd18b","#c5e2da","#f28c59","#8ac0d8"];
const windows=["#ffee8a","#ffeac3","#ff9463","#ffcf58","#ffe88b","#ffcc91"];

function lamp(g,l,x,z,h){
  g.cyl(steel,[x,h/2,z],.038,.063,h,null,5);
  l.box("#fff792",[x,h,z],[.26,.31,.26]);g.cone(steel,[x,h+.23,z],.23,.17,4);
}
function cottage(g,l,item){
  const {paint}=item;
  const roof=shingles[paint],oak=boards[paint],win=windows[paint];
  const wide=item.kind==="hotel",s=wide?1.98:1.18;
  const y=wide?2.3:1.28,h=.68+s*.23,d=wide?1.46:.96;
  g.box(blue,[0,-.33,0],[2*s+.2,1.75,2*d+.18]);
  g.box(oak,[0,y/2+.22,0],[2*s,y-.32,2*d]);
  g.box("#864838",[0,.57,0],[2*s+.1,.13,2*d+.065]);
  g.box(steel,[0,y,0],[2*s+.3,.17,2*d+.35]);
  for(const sign of [-1,1]){
    const z=sign*(d+.015);
    g.triangle(roof,[-s,y,z],[s,y,z],[0,y+h,z],sign===-1);
    const c=Math.hypot(h,s);
    const angle=-Math.atan2(h,s)*sign;
    g.box(roof,[sign*s*.5,y+h*.54,0],[c+.48,.17,2*d+.45],[0,0,angle]);
    g.box(white,[sign*s*.5,y+h*.54+.096,0],[c+.43,.10,2*d+.37],[0,0,angle]);
    l.box(win,[0,y+.35,z+sign*.02],[.38,.34,.043]);
    for(let k=0;k<(wide?2:1);k++){
      const floor=.88+k*.83;
      for(const b of [-1,1]){
        l.box(win,[b*s*.59,floor,z],[.37,.38,.055]);
        if(wide)l.box(win,[b*s*.29,floor,z],[.33,.38,.055]);
        l.box(win,[sign*s,floor,b*d*.52],[.05,.34,.41]);
      }
      if(k)l.box(win,[0,floor,z],[.42,.36,.055]);
    }
    g.box(steel,[0,.73,z],[.42,.78,.089]);
  }
  g.box(roof,[s*.57,y+.81,.2],[.295,1.06,.28]);
  g.box(white,[s*.57,y+1.36,.2],[.38,.14,.34]);
  if(wide)lamp(g,l,s*.56,d+.66,2.22);
}

function apartment(g,l,{paint,phase}){
  const w=paint%3===0?1.09:1.53,d=.99,base=2.85+phase*.64;
  g.box(blue,[0,0,0],[2*w+.22,2.8,2*d+.24]);
  g.box(["#ccd7eb","#b4b9d6","#85b3cd","#d3c4bf","#c4dae6","#e3e5eb"][paint],[0,base/2+.5,0],[2*w,base-.9,2*d]);
  g.box(white,[0,base,0],[2*w+.1,.22,2*d+.16]);
  g.box(blue,[.29,base+.28,.12],[w,.42,.92]);
  g.box(white,[.29,base+.51,.12],[w+.12,.11,.95]);
  g.box(shingles[paint],[0,base*.92,0],[2*w+.09,.155,2*d+.08]);
  for(let k=1;k<base-.51;k+=.68){
    for(const sign of [-1,1]){
      const lit=(k*11+phase*9+sign*2)%3>1.25;
      const m=lit?l:g,col=lit?windows[paint]:blue;
      m.box(col,[sign*w,k,0],[.06,.27,1.24]);
      m.box(col,[w*.4*sign,k,d*sign],[w*.85,.27,.06]);
      g.box(blue,[-w*.55*sign,k,d*sign],[w*.6,.27,.07]);
    }
  }
}
function shed(g,l,{paint}){
  g.box(boards[paint],[0,-.11,0],[2.7,1.95,1.78]);
  g.cyl("#659698",[0,.83,0],.93,.93,2.77,[0,0,turn],8);
  g.box(white,[0,1.71,0],[2.86,.13,.81]);
  l.box(windows[paint],[0,.71,0],[2.73,.21,1.81]);
}
function dome(g,l){
  g.cyl(blue,[0,.18,0],2.12,2.33,2.35,null,12);
  g.cyl(white,[0,1.6,0],2.01,2.01,1.3,null,12);
  g.cyl(steel,[0,1.77,0],2.05,2.05,.61,null,12);
  g.cyl(orange,[0,2.4,0],2.16,2.16,.34,null,12);
  for(let k=0;k<12;k++){
    const t=k*Math.PI/6;
    l.box(k%3?"#fef6bc":"#8ef3ff",[1.99*Math.sin(t),1.77,1.99*Math.cos(t)],[.72,.34,.106],[0,t,0]);
  }
  g.rock("#e0efff",[0,3.24,0],[1.64,1.64,1.64],null,1);
  g.box(steel,[0,1.08,2.13],[.81,1.64,.31]);
  g.box(white,[0,2.1,2.34],[1.32,.14,1.03]);
  g.cyl(orange,[0,.33,0],2.23,2.29,.28,null,12);
  lamp(g,l,1.47,1.78,2.14);
}
function stripes(g,l,buoy){
  if(buoy){
    g.cyl(steel,[0,.36,0],1.53,2.03,1.24,null,12);
    g.cyl(orange,[0,.9,0],1.89,1.89,.28,null,12);
  }else{
    g.box(blue,[0,-.06,0],[2.8,1.73,2.8]);
    g.box(white,[0,.79,0],[3.02,.24,3.02]);
  }
  for(let i=0;i<7;i++)g.cyl(i%2?white:red,[0,1.26+i*.8,0],.18,.19,.81,null,9);
  g.cyl(steel,[0,6.56,0],.38,.38,.16);
  l.ball("#ff5626",[0,6.78,0],.195);
  for(const sign of [-1,1]){
    g.rod(steel,[sign*1,.87,0],[0,3.84,0],.045);
    g.rod(steel,[0,.87,sign*1],[0,3.84,0],.045);
  }
}
function lighthouse(g,l){
  g.cyl(blue,[0,.36,0],1.6,1.83,2.4);
  for(let i=0;i<5;i++)g.cyl(i%2?red:white,[0,1.68+.94*i,0],1.25-.078*(i+1),1.25-.078*i,.96);
  g.box(steel,[0,1.28,1.12],[.76,1.8,.26]);
  g.cyl(steel,[0,5.99,0],1.26,1.2,.24);
  l.cyl("#ffeb89",[0,6.59,0],.71,.71,1.02);
  for(let i=0;i<6;i++){
    const a=Math.PI*i/3;
    g.cyl(steel,[Math.cos(a)*.71,6.6,Math.sin(a)*.71],.055,.05,1.12);
  }
  g.cone(red,[0,7.61,0],1.16,1.05,10);g.ball(white,[0,8.21,0],.15);
}
export function fixed(g,l,item){
  const {x,h,z,size,yaw,kind}=item;
  g.frame([x,h,-z],yaw,size);l.frame([x,h,-z],yaw,size);
  if(kind==="hotel"||kind==="cabin")cottage(g,l,item);
  if(kind==="tower")apartment(g,l,item);
  if(kind==="shed")shed(g,l,item);
  if(kind==="dome")dome(g,l);
  if(kind==="windsock")stripes(g,l,item.buoy);
  if(kind==="lighthouse")lighthouse(g,l);
}
