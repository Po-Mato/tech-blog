import {random,TAU} from "../paint.js";
import {assembly,turn,white,ice,orange,dark,snow,trim,lamp,red,gold,mint,iron,teal} from "./block.js";

const pines=[
  [-12.7,-5.2,2.16],[-12.43,-7.63,2.98],[-10.21,-8.32,2.17],[-9.57,-6.01,1.64],
  [-8.64,-5.31,2.78],[-6.49,-5.92,2.02],[-6.03,-4.51,1.7],[-5.6,-7.56,3.33],
  [-.35,-7.91,2.87],[-.67,-6.38,1.93],[.128,-4.28,1.84],[.08,-8.45,1.45],
  [3.21,-8.51,2.07],[4.48,-7.69,2.89],[3.56,-7.48,1.23],[4.18,-6.56,1.48],
  [10.82,-7.1,3.18],[11.86,-6.55,2.1],[12.81,-5.86,2.78],[11.67,-4.78,3.82],
  [12.96,-4.11,1.99],[10.61,-4.33,1.98],[9.5,-3.67,1.39],
  [6.88,.83,2.7],[7.33,-.5,1.74],[6.35,1.71,1.42],
  [-4.18,-1.62,1.67],[-2.13,-1.94,2.06],[-13.26,1.59,1.8],
  [-13.15,2.67,2.47],[-12.9,3.95,1.46],
  [-11.52,7.94,1.26],[10.76,8.036,1.36],[11.75,7.37,2.05],[12.62,6.34,1.01]
];
export const treeSites=pines;
function evergreen(set,x,z,height,rand,lanterns){
  const {b,lit,frame}=set;
  frame([x,0,z],rand()*TAU,height);
  const hue=rand()>.48?"#096573":"#13645a";
  b.cyl("#634466",[0,.16,0],.064,.075,.28,null,6);
  b.rock(snow,[0,.022,0],[.284,.096,.288]);
  for(let i=0;i<3;i++){
    const r=.331-.046*i,h=.444-.013*i,y=.368+i*.191;
    const rot=[0,.39*i,0];
    b.cone(hue,[0,y,0],r,h,7,rot);
    b.cone(i===2?snow:"#eefbff",[0,y+.084,0],r*.919,h*.968,7,rot);
    if(lanterns){
      for(let k=0;k<4;k++){
        const t=k*turn+i*.7;
        lit.ball([lamp,"#75fff0","#ff764b",white][k],[Math.sin(t)*r*.905,y-.154,Math.cos(t)*r*.905],.041,null,5);
      }
    }
  }
}
function figure({b,frame},x,z){
  frame([x,.032,z],-.368,1.08);
  b.ball(snow,[0,.41,0],[.411,.482,.423]);
  b.ball(snow,[0,1.034,.007],.344);
  b.cyl(red,[0,.747,0],.32,.346,.13);
  b.box(red,[.14,.576,.36],[.107,.398,.078],[.21,.06,.07]);
  for(const side of [-1,1]){
    b.rod("#734440",[side*.26,.49,0],[side*.72,.836,0],.036,5);
    b.rod("#734440",[side*.588,.741,0],[side*.782,.718,.02],.027,5);
    b.ball(dark,[side*.113,1.11,.32],.042,null,6);
  }
  for(let i=0;i<2;i++)b.ball(trim,[0,.357+i*.18,.427],.043,null,6);
  b.cone(orange,[0,1.029,.44],.079,.236,7,[turn]);
  b.cyl(teal,[0,1.39,0],.262,.224,.29);
  b.cyl(trim,[0,1.274,0],.373,.399,.08);
  b.cyl(orange,[0,1.36,0],.277,.276,.078);
}

export function village(root){
  const kit=assembly(root),{b,lit,frame,finish}=kit;
  const rand=random(77);
  pines.forEach(([x,z,h],i)=>evergreen(kit,x,z,h,rand,[6,11,18,23,29].includes(i)));
  frame();
  for(let j=0;j<49;j++){
    const [x,z,h]=pines[Math.floor(rand()*pines.length)];
    const a=rand()*TAU;
    b.rock("#e3f5ff",[x+.22*h*Math.sin(a),.036,z+.19*h*Math.cos(a)],[.134+rand()*.21,.153,.19+rand()*.37],[0,a,0]);
  }
  // Snow fences at the two curved sections.
  for(const [x,z,angle,repeat] of [[-12.95,-.22,-turn,3],[.52,-3.348,.138,4],[12.987,-4.32,.31,2],[6.92,-.53,turn,2]]){
    frame([x,0,z],angle);
    for(let i=0;i<=repeat;i++){
      b.cyl(iron,[i,.442,0],.065,.087,.88,null,7);
      b.ball(snow,[i,.92,0],.121,null,6);
      if(i!==repeat){
        b.box(orange,[i+.5,.45,0],[1,.223,.075]);
        b.box(white,[i+.5,.71,0],[1,.122,.116]);
      }
    }
  }
  figure(kit,5.662,1.489);
  frame();
  for(const [x,z] of [[-4.71,1.42],[-.716,-2.683],[5.623,-2.287],[7.88,2.112],[13.105,-3.232]]){
    b.cyl(trim,[x,1.115,z],.056,.087,2.133,null,7);
    b.cyl(iron,[x,.24,z],.144,.19,.466);
    b.cyl(gold,[x,2.055,z],.23,.191,.13);
    lit.cyl(lamp,[x,2.293,z],.198,.155,.407,null,6);
    b.cone(dark,[x,2.618,z],.316,.34,6);
    b.cone(snow,[x,2.68,z],.241,.259,6);
  }
  // Stable, fixed lights on the two gates.
  for(const side of [-1,1])for(let n=0;n<5;n++){
    b.box(n%2?ice:mint,[side*(1.16+.477*n),.081,2.85],[.217,.086,.14]);
  }
  return finish();
}
