import {limit,TAU} from "../paint.js";
import {motion,turn,teal,trim,dark,gold,snow,iron,red,orange,mint,white} from "./block.js";
const boot="#152642",face="#ffbc82",glass="#053753";

export function worker(parent,coat,cap,role){
  const vest=role==="ground";
  const carrier=role==="post";
  const doll=motion(parent,0,.016,0,({b})=>{
    b.ball(coat,[0,0,0],[.283,.317,.216],null,9);
    b.cyl(dark,[0,-.124,0],.272,.252,.096,null,9);
    b.box(gold,[0,-.111,.199],[.105,.1,.042]);
    for(const side of [-1,1]){
      b.box(vest?snow:cap,[.114*side,.045,.194],[.063,.251,.061],[0,.31*side,-.156*side]);
      if(carrier)b.box("#8b522b",[side*.186,.104,-.154],[.084,.318,.076]);
    }
    b.cyl(cap,[0,.205,0],.276,.286,.116,null,9);
    if(carrier){
      b.rounded("#98563d",[0,.13,-.223],[.478,.48,.278],.072);
      b.box(gold,[0,.216,-.356],[.407,.087,.03]);
      b.box(white,[0,.118,-.38],[.257,.19,.019]);
      for(const s of [-1,1])b.rod(red,[s*.127,.206,-.389],[0,.107,-.389],.017,4);
    }
  });
  const head=motion(doll,0,.445,0,({b})=>{
    b.ball(face,[0,0,.057],[.267,.234,.226],null,10);
    b.ball(coat,[0,.074,-.023],[.309,.289,.286],null,11);
    b.cyl(cap,[0,.154,0],.312,.317,.122,null,11);
    b.rounded(dark,[0,.049,.228],[.469,.187,.15],.066);
    b.box(glass,[0,.056,.309],[.364,.135,.018]);
    for(const s of [-1,1]){
      b.box(mint,[s*.111,.081,.33],[.055,.075,.017],[0,0,-.39]);
      b.cyl(vest?gold:cap,[s*.282,.018,0],.121,.121,.095,[0,0,turn]);
    }
    b.ball("#f89260",[0,-.096,.281],.048,null,7);
    if(vest)b.box(gold,[0,.163,.258],[.467,.072,.302]);
    else b.ball(white,[0,.377,0],.123,null,8);
  });
  const feet=[],arms=[];
  for(const side of [-1,1]){
    const leg=motion(doll,side*.123,-.168,0,({b})=>{
      b.cyl(trim,[0,-.115,0],.101,.094,.26,null,7);
      b.rounded(boot,[0,-.252,.031],[.192,.19,.277],.058);
      b.box(iron,[0,-.334,.035],[.19,.041,.273]);
    });
    feet.push(leg);
    const hand=motion(doll,side*.217,.139,0,({b,lit})=>{
      b.cyl(coat,[0,-.167,0],.114,.096,.332,null,8);
      b.ball(coat,[0,-.019,0],.115,null,7);
      b.cyl(white,[0,-.26,0],.101,.105,.045,null,8);
      b.ball(boot,[0,-.362,0],[.114,.138,.118],null,7);
      if(vest){
        b.cyl(iron,[0,-.362,0],.044,.053,.314,[turn],6);
        lit.cyl("#ff7533",[0,-.362,.374],.051,.058,.513,[turn],6);
        lit.ball("#ffe888",[0,-.362,.626],.059,null,7);
      }
    });
    arms.push(hand);
  }
  function animate(t,walk,at){
    const stride=Math.sin(walk);
    const cold=at.feel==null?0:limit(-at.feel/225);
    const bend=.02*cold*Math.cos(7*t);
    const step=carrier?.58:0;
    for(let i=0;i<2;i++){
      const side=i*2-1;
      feet[i].rotation.x=side*stride*step;
      const angle=vest?.38*Math.sin(2.66*t)+1.4:i===1&&!carrier?1.72+Math.sin(t*4.45)*.45:.385;
      arms[i].rotation.set(-.21-side*stride*step,.039,side*(angle+bend),vest?"XZY":"ZXY");
    }
    doll.position.y=.547-(carrier?.044*stride*stride:0)+.007*Math.sin(2*t)+bend*.29;
    doll.rotation.z=bend*1.9;
    head.rotation.x=Math.sin(3.2*t)*.075+.25*cold-.17;
    head.rotation.y=Math.sin(1.7*t+.385)*.276;
  }
  return {doll,animate};
}

const path=[[-3.42,-2.41],[-3.5,.11],[-1.71,1.93],[1.73,1.93],[-1.71,1.93],[-3.5,.11],[-3.42,-2.41]];
function walk(t){
  const moment=(t*.068+.11)%1;
  let dist=(1-Math.cos(TAU*moment))/2;
  const points=moment<.5?path.slice(0,4):path.slice(3);
  if(moment>=.5)dist=1-dist;
  const stretch=points.slice(1).map(([x,z],i)=>Math.hypot(x-points[i][0],z-points[i][1]));
  let cursor=dist*stretch.reduce((sum,d)=>sum+d,0);
  for(let i=0;i<3;i++){
    if(cursor<=stretch[i]||i===2){
      const [x,z]=points[i],[u,v]=points[i+1],ratio=cursor/stretch[i];
      return [x+(u-x)*ratio,z+(v-z)*ratio,Math.atan2(u-x,v-z),dist];
    }
    cursor-=stretch[i];
  }
}
export function groundCrew(parent,tick){
  const marshaller=worker(parent,orange,gold,"ground");
  const mail=worker(parent,teal,red,"post");
  const photographer=worker(parent,red,white,"photo");
  marshaller.doll.position.set(2,0,5.41);marshaller.doll.rotation.y=-1.32;
  photographer.doll.position.set(8.89,0,2.234);photographer.doll.rotation.y=-.86;
  let orientation=0;
  tick.push((t,s,dt)=>{
    marshaller.animate(t,0,s);marshaller.doll.position.y+=.081;
    photographer.animate(t+.74,0,s);
    const [x,z,angle,track]=walk(t);
    orientation+=Math.atan2(Math.sin(angle-orientation),Math.cos(angle-orientation))*limit(dt*7);
    mail.doll.position.set(x,0,z);
    mail.doll.rotation.y=orientation;
    mail.animate(t,TAU*track*14,s);
  });
}
