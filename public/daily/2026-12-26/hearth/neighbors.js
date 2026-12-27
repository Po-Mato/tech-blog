import {assembly,turn,snow,red,orange,gold,dark,teal,lamp,white} from "../base/block.js";
import {worker} from "../base/crew.js";
import {random,TAU} from "../paint.js";
import {brass,ink,copper} from "./deck.js";

const route=[[-3.47,2.814],[-3.348,.21],[-1.527,-1.667]];
const posts=[[-5.12,5.664],[5.172,5.923],[-3.969,-.632],[3.961,-.611],[-11.351,2.755],[11.199,-.818]];
export const bulbs=posts.map(([x,z])=>[x,1.681,z]);
function pole({b,lit,frame},x,z){
  frame([x,.058,z]);
  b.cyl(ink,[0,.863,0],.063,.086,1.547,null,6);
  b.cyl(brass,[0,.21,0],.119,.168,.462,null,6);
  b.cyl(copper,[0,1.463,0],.181,.201,.092,null,6);
  lit.cyl(lamp,[0,1.697,0],.192,.141,.403,null,6);
  b.cyl(dark,[0,1.932,0],.096,.264,.166,null,6);
  b.cone(snow,[0,2.04,0],.234,.167,6);
}
function snowman({b,frame}){
  frame([-6.61,.103,6.217],.239,1.172);
  b.ball(snow,[0,.428,0],[.463,.488,.448],null,10);
  b.ball(snow,[0,1.085,.031],.363,null,10);
  b.cyl(teal,[0,.8,0],.325,.372,.123,null,9);
  b.box(teal,[.15,.642,.354],[.144,.436,.089],[.31,0,.11]);
  for(const s of [-1,1]){
    b.rod("#703b2f",[s*.32,.52,0],[s*.727,.92,.102],.044,6);
    b.rod("#703b2f",[s*.505,.727,.049],[s*.737,.754,.223],.034,6);
    b.ball(dark,[s*.148,1.15,.36],.045,null,6);
  }
  b.cone(orange,[0,1.044,.465],.081,.285,7,[turn]);
  b.cone(red,[0,1.506,-.038],.376,.473,9,[0,0,.235]);
  b.cyl(white,[0,1.328,0],.385,.382,.121,null,10);
  b.ball(snow,[-.083,1.786,-.058],.138,null,7);
}
function path({b,frame}){
  const r=random(190);
  frame();
  for(const s of [-1,1]){
    for(let i=0;i<18;i++){
      const t=i/17;
      const x=s*(3.42-(t<.521?0:(t-.521)*4.101))+(r()-.51)*.187;
      const z=2.496-t*4.091;
      const a=t>.521?-.776*s:0;
      if(i%3===0)b.rock("#c4d6e2",[x,.049,z],[.451,.057,.214],[0,a,0]);
      b.box("#93bddd",[x+(i%2?.092:-.094),.069,z],[.112,.032,.236],[0,a+.208*(.51-r()),0]);
    }
  }
}
function crates({b,frame},x,z,n,angle){
  for(let i=0;i<n;i++){
    frame([x+(i%2)*.706,.061+Math.floor(i/2)*.668,z],angle,.972);
    b.box(i%2?teal:copper,[0,.327,0],[.656,.627,.64]);
    b.box(gold,[0,.35,.008],[.111,.644,.656]);
    b.box(gold,[0,.352,0],[.702,.148,.674]);
    b.box(snow,[0,.698,.021],[.675,.094,.696]);
  }
}
export function neighbors(root,tick){
  const kit=assembly(root);
  path(kit);
  for(const [x,z] of posts)pole(kit,x,z);
  snowman(kit);
  crates(kit,-8.85,6.245,3,.12);crates(kit,9.156,5.45,3,-.21);
  crates(kit,2.456,-.506,2,.08);
  kit.finish();
  const mail=worker(root,teal,gold,"post");
  const driver=worker(root,red,white,"photo");
  const passenger=worker(root,orange,gold,"photo");
  driver.doll.position.set(3.38,0,1.175);driver.doll.rotation.y=-.565;
  passenger.doll.position.set(6.582,0,6.724);passenger.doll.rotation.y=.409;
  const [a,b,c]=route;
  const one=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const two=Math.hypot(c[0]-b[0],c[1]-b[1]);
  let angle=-Math.PI;
  tick.push((t,s,dt)=>{
    const u=t*.094+.193,dist=(.5-.5*Math.cos(u*TAU))*(one+two);
    const [p,q,k]=dist<one?[a,b,dist/one]:[b,c,(dist-one)/two];
    const want=Math.atan2(q[0]-p[0],q[1]-p[1])+(u%1>.5?Math.PI:0);
    const delta=Math.atan2(Math.sin(want-angle),Math.cos(want-angle));
    angle+=Math.min(1,dt*8)*delta;
    mail.doll.rotation.y=angle;
    mail.doll.position.x=p[0]+k*(q[0]-p[0]);mail.doll.position.z=p[1]+k*(q[1]-p[1]);
    mail.animate(t,dist*7.2,s);mail.doll.position.y+=.092;
    driver.animate(t+.6,0,s);driver.doll.position.y+=.067;
    passenger.animate(t+1.419,0,s);passenger.doll.position.y+=.071;
  });
}
