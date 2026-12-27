import {TAU,limit} from "../paint.js";
import {assembly,turn,motion,red,gold,orange,white,ice,shade,dark,trim,line,glass,teal,snow,iron,lamp} from "./block.js";

export function beacon(root,progress,tick){
  const {part,b,lit,dim,finish}=assembly(root);
  part.position.set(-3.4,0,-5.45);
  const count=progress.tower.solved;
  const cyl=(ink,y,r,bottom,h,n=12)=>b.cyl(ink,[0,y,0],r,bottom,h,null,n);
  cyl(iron,.24,2.03,2.24,.4);
  cyl(dark,.54,1.81,2.04,.37);
  cyl(white,2.71,1.09,1.52,4.2);
  cyl(red,1.74,1.413,1.488,.72);
  cyl(red,3.52,1.219,1.296,.78);
  cyl(line,4.58,1.12,1.18,.45);
  cyl(trim,4.98,1.72,1.11,.54);
  cyl(red,5.27,2.28,2.17,.23);
  cyl(snow,5.42,2.23,2.26,.11);
  cyl(dark,5.61,1.65,1.67,.34);
  cyl(white,7.23,2.1,2.24,.24);
  cyl(red,7.49,1.94,2.1,.32);
  cyl(snow,7.69,1.69,2,.19);
  cyl(iron,7.98,.49,.63,.45);
  cyl(dark,8.24,.32,.51,.34);
  for(let i=0;i<12;i++){
    const a=TAU*i/12;
    const radial=(r,y,t=a)=>[Math.sin(t)*r,y,Math.cos(t)*r];
    const side=a+Math.PI/12,other=a-Math.PI/12;
    const litUp=(i+2)%12<Math.ceil(count/2);
    const ink=litUp?lamp:i%3===1?"#2593ac":"#174161";
    (litUp?dim:b).quad(ink,radial(1.66,5.68,other),radial(1.66,5.68,side),radial(2.06,7.13,side),radial(2.06,7.13,other));
    b.rod(line,radial(2.06,7.14,side),radial(1.66,5.68,side),.059,5);
    b.rod(trim,radial(2.17,5.48,side),radial(2.17,6,side),.04,5);
    b.rod(white,radial(2.17,6,side),radial(2.17,6,other),.045,5);
    if(i%2===0)lit.ball("#fff1a2",radial(2.17,6,side),.086,null,5);
  }
  for(const i of [-1,1]){
    b.box(trim,[i*.66,1.24,1.32],[.12,1.85,.12]);
    b.rod(shade,[i*.86,4.2,0],[i*1.97,5.25,0],.082);
  }
  b.box(dark,[0,1.46,1.41],[.99,1.48,.19]);
  dim.box(lamp,[0,1.75,1.52],[.54,.58,.056]);
  b.rounded(red,[0,2.35,1.46],[1.65,.21,.95],.1);
  b.box(white,[0,2.47,1.47],[1.64,.08,.9]);
  b.box(iron,[0,.44,1.71],[1.63,.36,.83]);
  b.box(ice,[0,.24,2.17],[1.84,.34,.62]);
  b.box(iron,[0,.13,2.53],[2.08,.2,.42]);
  const radar=motion(part,0,8.38,0,({b,lit})=>{
    b.box(trim,[0,.29,0],[.23,.68,.44]);
    b.box(red,[0,.92,0],[2.63,.86,.29]);
    b.box(white,[0,1.31,0],[2.66,.14,.34]);
    for(let i=-4;i<=4;i++)b.box(white,[i*.29,.92,.151],[.065,.71,.06]);
    for(const side of [-1,1]){
      b.rod(trim,[0,.03,0],[1.12*side,.61,-.16],.082);
      lit.ball("#ff5848",[1.26*side,1.43,0],.11,null,7);
    }
  });
  tick.push(t=>{radar.rotation.y=t*.71-.55});
  return finish();
}

function turbine(root,x,z,sz,start,tick){
  const {part,b,finish}=assembly(root);
  part.position.set(x,0,z);part.scale.setScalar(sz);
  b.cyl(iron,[0,.3,0],1.04,1.24,.7);
  b.cyl(white,[0,3.09,0],.19,.54,5.65);
  b.cyl(red,[0,1.27,0],.463,.51,.65);
  const rotor=motion(part,0,5.81,0,({b})=>{
    b.rounded(white,[0,.17,-.11],[.79,.74,1.64],.18);
    b.box(iron,[0,.15,-.95],[.42,.36,.05]);
    b.box(red,[0,.54,-.37],[.78,.09,.48]);
  });
  const fan=motion(rotor,0,.14,.79,({b})=>{
    for(let i=0;i<3;i++){
      const a=TAU*i/3,c=Math.cos(a),s=Math.sin(a);
      const p=(x,y,z=0)=>[c*x-s*y,c*y+s*x,z];
      const p0=p(-.09,.18),p1=p(.13,.2),p2=p(.155,.84,.062),p3=p(-.225,.93,-.055);
      b.quad(white,p0,p1,p2,p3);
      const p4=p(.128,2.58,.14),p5=p(-.093,2.58,.08);
      b.quad(white,p3,p2,p4,p5);
      b.quad(red,p5,p4,p(.079,2.97,.14),p(-.051,3.01,.11));
    }
    b.ball(red,[0,0,.12],[.36,.36,.44]);
    b.ball(white,[0,0,.36],[.26,.26,.3]);
  });
  let rotation=start;
  tick.push((t,s,dt)=>{
    rotation+=s.force*dt*.157;
    fan.rotation.z=rotation;
    rotor.rotation.y=s.force?s.bearing+Math.PI:.4;
  });
  finish();
}

export function power(root,tick){
  turbine(root,-11.55,-6.64,1.055,.58,tick);
  turbine(root,-7.35,-7.46,.713,1.11,tick);
  const {part,b,dim,lit,finish}=assembly(root);
  part.position.set(-12.14,0,-3.61);part.rotation.y=.48;
  for(const side of [-1,1]){
    b.box(trim,[side*.9,.71,0],[1.72,1.41,1.54]);
    b.box(teal,[side*.9,.74,.76],[1.52,1.21,.15]);
    for(let i=0;i<3;i++)dim.box(i===2?"#8cf6dc":"#9ef8ff",[side*1.26,.55+i*.21,.86],[.35,.105,.067]);
    b.rod(gold,[side*1.62,.47,0],[side*1.91,.47,0],.112);
    b.rod(orange,[side*1.91,.47,0],[side*1.91,.47,-1.57],.12);
  }
  b.rounded(snow,[0,1.54,0],[3.89,.31,1.85],.17);
  b.box(dark,[0,1.91,0],[3.21,.16,1.49],[.27]);
  for(const x of [-1.05,0,1.05])for(const z of [-.34,.34]){
    b.box(glass,[x,2.01-z*.274,z],[.99,.075,.61],[.27]);
    b.box(shade,[x,2.053-z*.274,z],[.033,.032,.6],[.27]);
  }
  lit.ball("#72fff1",[1.57,1.59,.93],.137,null,6);
  finish();
}

export function windsock(root,tick){
  const {part,b,lit,finish}=assembly(root);
  part.position.set(12.83,0,3.09);
  b.cyl(dark,[0,.32,0],.39,.48,.61,null,8);
  b.cyl(line,[0,2.48,0],.075,.096,4.81,null,8);
  for(let i=0;i<4;i++)b.cyl(red,[0,.91+i,0],.104,.104,.5,null,8);
  lit.ball("#ff643c",[0,4.91,0],.149,null,7);
  const swivel=motion(part,0,4.7,0,({b})=>{
    for(const i of [-1,1])b.rod(iron,[0,0,0],[.28*i,0,.51],.035);
  });
  const pieces=[];
  let parent=swivel;
  for(let i=0;i<6;i++){
    const width=.29-.023*i;
    parent=motion(parent,0,0,i?.38:.51,({b})=>{
      b.cyl(i%2?white:red,[0,0,.197],width-.023,width,.405,[turn],8);
    });
    pieces.push(parent);
  }
  tick.push((t,{bearing,force})=>{
    const tension=limit(force/8),sway=limit(force/3.6);
    swivel.rotation.y=bearing+sway*.17*Math.sin(3.22*t);
    pieces.forEach((el,i)=>el.rotation.x=(i?.073:1.22)*(1-tension)+sway*.13*Math.sin(6.4*t-i*.67));
  });
  finish();
}
