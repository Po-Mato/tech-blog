import {TAU,limit} from "../paint.js";
import {assembly,motion,turn,gable,pane,white,dark,line,glass,trim,mint,orange,teal,red,gold,snow,iron,lamp} from "./block.js";

const braces="#206278",cable="#654342",wood="#a6562e",cream="#fff0bb";
export const badgePaint=["#f47731","#31c9ca","#ee515a","#eeaa00","#5cc169","#956df8"];

// One textile panel for each itinerary. The badge colours appear on the
// gable when the corresponding stamp set is complete.
function envelope(part){
  const {b,lit,finish}=assembly(part);
  const shape=[
    [-2.38,.43],[-2.1,.56],[-1.55,.93],[-1.12,1.27],[-.67,1.48],
    [-.04,1.74],[.61,1.76],[1.26,1.58],[1.79,1.17],[2.17,.65],[2.27,.18]
  ];
  const position=(i,j,extra=0)=>{
    const [h,r]=shape[i],radius=r*(1+[0,.068,.073,.068][j%4])+extra;
    const t=j*TAU/48;
    return [Math.sin(t)*radius,h,Math.cos(t)*radius];
  };
  for(let j=0;j<48;j++){
    const strip=Math.floor(j/4),alt=strip%2===1;
    for(let i=0;i<shape.length-1;i++){
      const band=i===5||i===6;
      const color=i===1||i===9?gold:band?(alt?teal:braces):alt?cream:(strip%3===0?"#e73f2b":red);
      b.quad(color,position(i,j),position(i,j+1),position(i+1,j+1),position(i+1,j));
      if(j%4===0&&i<5)b.rod(cable,position(i,j,.02),position(i+1,j,.02),.012,4);
    }
    if(j%12===0){
      const t=(j+6)*TAU/48;
      const dx=Math.sin(t),dz=Math.cos(t);
      b.rod(cable,[.65*dx,-1.98,.65*dz],[.512*dx,-3.04,.512*dz],.029,5);
    }
  }
  b.cyl(dark,[0,2.29,0],.24,.32,.098,null,12);
  b.cyl(wood,[0,-2.44,0],.469,.453,.16);
  lit.ball("#ffce4b",[0,-2.72,0],[.121,.26,.121],null,7);
  b.rounded(wood,[0,-3.347,0],[.813,.757,.81],.15);
  b.box(orange,[0,-3.063,0],[.932,.175,.95]);
  b.box(gold,[0,-3.595,0],[.812,.114,.801]);
  for(const i of [-1,1])b.box(cable,[0,-3.31,i*.251],[.856,.563,.073]);
  finish();
}
function balloon(parent,stamps,tick){
  const holder=motion(parent,2.19,0,-5.71,({b})=>{
    b.cyl(trim,[0,.28,0],1.19,1.51,.49,null,10);
    b.cyl(snow,[0,.6,0],1.13,1.2,.26,null,10);
    b.cyl(orange,[0,.81,0],.86,.9,.28,null,10);
  });
  const poles=assembly(holder);
  envelope(poles.part);
  const fixtures=[];
  for(const side of [-1,1]){
    const line=motion(holder,side*.75,.74,0,({b})=>b.cyl(cable,[0,.5,0],.017,.017,1,null,4));
    fixtures.push(line);
  }
  tick.push((t,s)=>{
    const wind=limit(s.force/15);
    const n=1+.077*Math.sin(1.94*t);
    const {part}=poles;
    part.position.set(s.east*wind*n,6.14+stamps.patches*.116+.215*Math.sin(t*1.21),s.south*wind*n);
    part.rotation.set(.033*Math.sin(.89*t)+.108*s.south*wind,t*.069,.046*Math.sin(t*1.37)-.108*s.east*wind);
    for(let i=0;i<2;i++){
      const anchor=fixtures[i],d=part.position;
      const u=d.x+(i?-.47:.47),v=d.y-4.33,w=d.z;
      const horizontal=Math.hypot(u,w);
      anchor.rotation.set(Math.atan2(horizontal,v),Math.atan2(u,w),0,"YXZ");
      anchor.scale.y=Math.hypot(horizontal,v);
    }
  });
}

export function post(root,profile,tick){
  const {stamps}=profile;
  balloon(root,stamps,tick);
  const kit=assembly(root),{part,b,dim,lit,finish}=kit;
  part.position.set(1.83,0,-.59);part.rotation.y=.087;
  const w=4.67,d=3.62,h=2.14;
  b.box("#009993",[0,h/2,0],[w,h,d]);
  b.box(braces,[0,.29,0],[4.8,.46,3.76]);
  b.box(cream,[0,1.82,0],[w+.17,.23,d+.17]);
  b.box(trim,[0,.098,0],[5.04,.176,4.01]);
  for(const side of [-1,1]){
    for(const z of [-1,1])pane(kit,side*2.35,1.22,z*.835,1.15,.75,true,side*turn);
    pane(kit,side*1.37,1.11,1.87,1.33,.92,side<0||stamps.places>0);
    pane(kit,side*1.18,1,-d/2,1.73,.81,true,Math.PI);
    b.box(white,[side*2.19,.95,1.846],[.143,1.71,.187]);
  }
  gable(kit,w,h,d,1.39,cream,red);
  b.box(red,[0,1.08,1.899],[1.013,2.11,.17]);
  b.box(white,[0,.99,1.99],[.791,.17,.11]);
  b.box(wood,[0,.9,2.07],[.613,.087,.054]);
  b.box(glass,[0,1.56,2.03],[.72,.68,.102]);
  dim.box(lamp,[0,1.56,2.105],[.57,.51,.084]);
  b.rounded(trim,[0,2.66,1.91],[1.56,.877,.23],.083);
  lit.box(cream,[0,2.66,2.056],[1.31,.639,.077]);
  for(const side of [-1,1])b.rod(red,[0,2.51,2.148],[side*.654,2.95,2.148],.066,6);
  b.rod(gold,[-2.49,1.96,2.22],[2.49,1.96,2.22],.046);
  for(let i=0;i<6;i++){
    const x=(i<3?i-3:i-2)*.654;
    const achieved=stamps.at[i]===4||stamps.patches===6;
    const ink=achieved?badgePaint[i]:i%2?mint:cream;
    b.triangle(ink,[x-.28,1.92,2.22],[x,1.41,2.29],[x+.28,1.92,2.22]);
    if(achieved)lit.cyl(gold,[x,1.75,2.31],.082,.082,.048,[turn],6);
  }
  // Pillar box and parcels.
  b.cyl(red,[2.43,.782,2.5],.303,.273,1.27,null,14);
  b.ball(red,[2.43,1.465,2.5],[.325,.25,.325]);
  b.cyl(iron,[2.43,.127,2.5],.37,.416,.246);
  b.cyl(cream,[2.43,1.323,2.5],.33,.33,.091);
  b.box(white,[2.43,.97,2.791],[.35,.21,.109]);
  b.box(dark,[2.43,1.144,2.822],[.396,.121,.068]);
  for(const [i,[x,h,z,c]] of [[-1.99,.26,2.42,orange],[-1.27,.26,2.49,gold],[-1.89,.78,2.42,red]].entries()){
    b.box(c,[x,h,z],[.654,.508,.642]);
    b.box(i===1?line:cream,[x,h,z],[.131,.53,.659]);
    b.box(white,[x,h+.264,z],[.58,.04,.083]);
  }
  finish();
}
