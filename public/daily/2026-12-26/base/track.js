import {TAU} from "../paint.js";
const turn=TAU/4;
export const circuit=4*(14.62-3.5+9.78-3.5)+TAU*3.5;
export function corner(a,b,r,dist){
  const wide=2*(a-r),high=2*(b-r),bend=turn*r;
  const length=2*(high+wide)+TAU*r;
  let d=((dist%length)+length)%length;
  const signs=[[1,1],[-1,1],[-1,-1],[1,-1]];
  for(let i=0;i<4;i++){
    const side=i%2?wide:high,angle=i*turn;
    const [cx,cz]=signs[i];
    const arc=angle+Math.max(0,d-side)/r;
    if(d<=side+bend||i===3){
      const straight=Math.min(0,d-side);
      const cs=Math.cos(arc),sn=Math.sin(arc);
      const x=cx*(a-r)+r*cs-sn*straight;
      const z=cz*(b-r)+r*sn+cs*straight;
      return {x,z,yaw:-arc,n:[cs,sn]};
    }
    d-=side+bend;
  }
}
export const position=d=>corner(14.62,9.78,3.5,d);

// A soft stop at the two platforms. The derivative is non-negative,
// and reaches zero only at a station. Distance is in model units.
export function service(clock){
  const v=(clock+2.35)/13.8;
  return 29.55+(v-Math.sin(v*TAU)/TAU)*circuit/2;
}
export const gap=3.16,truck=.861;
export function bodyAt(d){
  const rear=position(d-truck),front=position(d+truck);
  const x=(front.x+rear.x)*.5,z=(front.z+rear.z)*.5;
  return {x,z,yaw:Math.atan2(front.x-rear.x,front.z-rear.z)};
}
export function consist(time,d=service(time)){
  return [bodyAt(d+gap),bodyAt(d),bodyAt(d-gap)];
}


export function atTrain(v,d,x,y){
  for(const car of consist(0,d)){
    const {yaw,x:a,z:b}=car;
    for(const shift of [-.94,0,.94]){
      const [left,top,depth]=v.project([a+Math.sin(yaw)*shift,1.04,b+Math.cos(yaw)*shift]);
      const cover=Math.max(9,1.06*v.focal/depth);
      if(depth>0&&Math.hypot(x-left,y-top)<=cover)return true;
    }
  }
  return false;
}

// One lap with six composed stopping points. The centre car is the
// origin of each view. Keep the camera outside the bend when turning.
const platforms=[
  [40.6,-.62,.31,15.9,10.35,2.1,1.68],
  [54,-1.15,.44,18.6,11.6,2.1,2.18],
  [71.2,-2.89,.29,17.4,11.5,3.09,1.15],
  [84,2.55,.43,15.1,9.73,1.92,1.26],
  [99.1,1.02,.37,16.8,10.76,2.29,1.42],
  [114.3,.46,.255,17,10.4,2.29,1.83]
];
const at=n=>platforms[n-1];
export function park(n){
  const [d,yaw,pitch,w,h,level,offset]=at(n);
  const {x,z}=bodyAt(d);
  return [x-Math.sin(yaw)*offset,level,z-Math.cos(yaw)*offset,yaw,pitch,w,h];
}
export const stopDistance=n=>at(n)[0];
function phase(d){
  const laps=Math.floor((d-29.55)/circuit);
  let lo=laps*27.6-2.35,hi=lo+27.6;
  for(let j=0;j<42;j++){
    const mid=(lo+hi)/2;
    if(service(mid)>d)hi=mid;else lo=mid;
  }
  return lo;
}
export function timeTable(){
  let time=0,station=0,d=service(0),from=d,to=d,t=1,duration=.69;
  function aim(n,quick=false){
    const old=station;
    const onward=n>0&&old>0&&(n===old+1||old===6&&n===1);
    from=d;duration=onward?1.66:.88;t=quick?1:0;
    if(n){
      const target=stopDistance(n);
      let span=((target-d)%circuit+circuit)%circuit;
      if(!onward&&span>circuit*.5)span-=circuit;
      to=from+span;if(quick)d=to;
    }else{
      if(old)time=phase(d);
      from=to=d;t=1;
    }
    station=n;
    return {duration,track:onward&&!quick};
  }
  function step(delta,ticking){
    if(!station){
      if(ticking)time+=delta;
      d=service(time);return false;
    }
    if(t>=1)return false;
    t=Math.min(1,t+delta/duration);
    const q=t*t*(3-2*t);
    d=from+(to-from)*q;
    return t<1;
  }
  function arc(q){
    const a=bodyAt(from),b=bodyAt(to),p=bodyAt(from+(to-from)*q);
    return [p.x-(1-q)*a.x-q*b.x,p.z-(1-q)*a.z-q*b.z];
  }
  return {step,aim,arc,current:()=>d,reset(){time=0;station=0;d=service(0);t=1}};
}
