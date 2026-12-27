import {Batch,glow} from "../flight/geometry.js";
import {assembly,motion,red,orange,gold,white,iron,trim,dark,snow,line,glass,teal} from "./block.js";
import {limit,TAU} from "../paint.js";

const cold="#51ebff",mild="#ffd06c",rail="#25475f";
const masks=["abcdef","bc","abged","abcdg","bcfg","afgcd","afgecd","abc","abcdefg","abcdfg"];
const bars=[
  ["a",0,.33,.33,.058],["b",.153,.16,.058,.288],["c",.153,-.16,.058,.288],["d",0,-.33,.33,.058],
  ["e",-.153,-.16,.058,.288],["f",-.153,.16,.058,.288],["g",0,0,.35,.058]
];
export function digits(value){
  if(value==null)return ["g","g","g","g"];
  const amount=Math.abs(value);
  return [value<0?"g":"",amount>=100?masks[Math.trunc(amount/100)]:"",masks[Math.trunc(amount/10)%10],masks[amount%10]];
}
export const height=value=>value==null?0:.096+3.54*limit((value+300)/500);
function readout(parent,x,field,color,tick){
  const {part,b,finish}=assembly(parent);
  part.position.x=x;
  b.rounded(dark,[0,1.44,0],[2.78,1.36,.38],.18);
  b.rounded(rail,[0,1.44,.14],[2.59,1.22,.23],.09);
  b.box(trim,[0,4.36,0],[.46,4.51,.54]);
  b.cyl(snow,[0,6.67,0],.48,.48,.22,null,12);
  b.cyl(color,[0,6.85,0],.205,.276,.32,null,12);
  b.ball(trim,[0,2.501,.185],.521);
  b.ball(color,[0,2.53,.292],.355);
  for(let i=0;i<=10;i++){
    const extent=i%2===0?.352:.174;
    b.box(i===6?gold:white,[-.251-extent/2,2.73+.354*i,.051],[extent,.075,.155]);
    if(i===6)b.box(gold,[.432,2.73+.354*i,.046],[.442,.075,.155]);
  }
  b.cyl(glass,[0,4.557,.272],.15,.15,3.709);
  const shaft=motion(part,0,2.697,.296,({lit})=>{
    lit.cyl(color,[0,.5,0],.181,.181,1,null,9);
  });
  // Position the seven segments once. Missing values use four dashes
  // and an empty shaft so a missing reading cannot look like freezing.
  const segments=new Batch();
  const matrix=[];
  const segment=(k,key,draw)=>{
    const start=segments.pos.length;
    draw();
    matrix.push({start,end:segments.pos.length,k,key});
  };
  for(let k=0;k<4;k++){
    const x=(k-1.5)*.543+(k===3?.066:-.033);
    for(const [key,a,y,w,h] of bars){
      segment(k,key,()=>segments.box(color,[x+a,1.43+y,.302],[w,h,.08]));
    }
  }
  segment(4,".",()=>segments.box(color,[.54,1.114,.316],[.091,.09,.076]));
  segment(4,".",()=>segments.tube(line,[1.067,1.843,.295],.083,.022,null,TAU,8));
  const digitsMesh=segments.mesh(glow());
  part.add(digitsMesh);
  // A repeater faces the railway. It shares the live segment buffer;
  // reverse the pair horizontally so that air is always on the left.
  const rear=digitsMesh.clone();
  rear.rotation.y=Math.PI;rear.position.set(-2*x,1.67,-.93);
  part.add(rear);
  b.rounded(dark,[0,3.112,-.95],[2.89,1.31,.43],.18);
  b.rounded(rail,[0,3.112,-1.065],[2.71,1.163,.24],.1);
  b.box(iron,[0,1.513,-.957],[.185,2.76,.16]);
  b.box(iron,[0,3.112,-.52],[.165,.165,.78]);
  b.box(snow,[0,3.82,-.952],[2.94,.188,.628]);
  b.box(field==="air"?teal:orange,[0,2.386,-1.001],[2.867,.132,.296]);
  const colorBuffer=digitsMesh.geometry.attributes.color;
  const original=colorBuffer.array.slice();
  let seen;
  tick.push((t,s)=>{
    const n=s[field];if(n===seen)return;
    const code=digits(n);code.push(n==null?"":".");
    shaft.children[0].visible=n!=null;
    shaft.scale.y=Math.max(.001,height(n));
    const pigment=colorBuffer.array;
    for(const {start,end,k,key} of matrix){
      const on=code[k].includes(key);
      for(let i=start;i<end;i+=3){
        pigment[i]=on?original[i]:.012;
        pigment[i+1]=on?original[i+1]:.041;
        pigment[i+2]=on?original[i+2]:.082;
      }
    }
    colorBuffer.needsUpdate=true;
    seen=n;
  });
  finish();
}

export function station(root,tick){
  const kit=assembly(root);
  const {b,lit,part,finish}=kit;
  part.position.set(7.62,0,-6.19);part.rotation.y=-.59;
  b.rounded(iron,[0,.279,0],[6.272,.58,2.473],.215);
  b.rounded(snow,[0,.573,0],[6.31,.174,2.502],.084);
  b.box(trim,[0,.79,0],[5.76,.32,.9]);
  for(const sign of [-1,1]){
    b.box(sign<0?orange:teal,[1.51*sign,.822,.907],[2.87,.182,.331]);
    b.cyl(white,[sign*1.531,1.431,-.417],.381,.519,1.537);
  }
  readout(part,-1.46,"air",mild,tick);
  readout(part,1.46,"feel",cold,tick);
  b.cyl(iron,[0,3.24,-.61],.063,.156,5.51);
  for(let i=0;i<3;i++)b.cyl(red,[0,3.6+i,-.61],.098,.136,.398);
  lit.ball("#ff4733",[0,6.06,-.61],.119);
  b.rod(line,[0,2.4,-.61],[1.264,4.02,0],.057);
  b.rod(line,[0,2.4,-.61],[-1.264,4.02,0],.057);
  const meter=motion(part,0,5.82,-.61,({b})=>{
    for(let i=0;i<3;i++){
      const a=i*TAU/3,x=Math.sin(a),z=Math.cos(a);
      b.rod(iron,[0,0,0],[x*.95,0,z*.95],.056);
      b.ball(white,[x*.95,0,z*.95],[.237,.216,.223],null,7);
      b.cyl(red,[x*.95,.06,z*.95],.221,.238,.11,null,8);
    }
  });
  let turnAngle=0;
  tick.push((t,s,dt)=>{
    turnAngle+=dt*(s.speed??0)*.041;
    meter.rotation.y=turnAngle;
  });
  finish();
}
