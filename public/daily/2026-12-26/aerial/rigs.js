import * as T from "../flight/engine.js";
import {Batch,enamel,glow,turn} from "../flight/geometry.js";
import {limit} from "../paint.js";
import {transit} from "./transit.js";
import {fixed} from "./houses.js";

const blue="#527191";
const white="#f7f6ec",steel="#385173",red="#ef462f",dark="#112c49",brass="#f99833";
function pivot(node,prop,y=0){
  const {x,h,z,yaw,size}=prop;
  node.position.set(x,h+y*size,-z);
  node.rotation.y=yaw;node.scale.setScalar(size);
  return node;
}
function turbine(g,prop,root,animate){
  const {x,h,z,size,yaw,phase}=prop;
  g.frame([x,h,-z],yaw,size);
  g.cyl(blue,[0,-.22,0],1.12,1.33,1.9,null,9);
  g.cyl(white,[0,4.18,0],.247,.55,8.45,null,8);
  g.cyl(red,[0,1.58,0],.514,.545,.31);
  g.rounded(white,[0,8.34,-.13],[.84,.79,2.03],.23);
  g.box(steel,[0,8.33,-1.14],[.45,.38,.043]);
  const parts=new Batch();
  for(let k=0;k<3;k++){
    const t=k*Math.PI*2/3;
    const p=(x,y,z=0)=>[Math.cos(t)*x-Math.sin(t)*y,Math.cos(t)*y+Math.sin(t)*x,z];
    for(const side of [-1,1]){
      parts.quad(white,p(-.12,.31),p(.11,.31),p(.185,1.57,side*.12),p(-.28,1.51,side*.12),side===-1);
      parts.quad(white,p(-.28,1.51,side*.12),p(.185,1.57,side*.12),p(.14,4.13),p(-.08,4.13),side===-1);
    }
    parts.quad(red,p(-.08,4.12),p(.14,4.12),p(.123,4.51),p(-.049,4.51));
  }
  parts.ball(white,[0,0,0],[.42,.42,.51]);
  parts.ball(red,[0,0,.32],[.318,.318,.264]);
  const hub=pivot(new T.Group(),prop,8.4),motor=parts.mesh(enamel());hub.add(motor);motor.position.z=1.1;
  root.add(hub);
  animate.push(time=>{motor.rotation.z=time*(.73+phase*.04)+phase});
}
function streamer(prop,world,root,animate){
  const wind=world.shots[prop.index].wind;
  const staff=pivot(new T.Group(),prop,6.1);root.add(staff);
  const power=limit(wind.force/6),bearing=Math.atan2(wind.right,-wind.along);
  const chain=[];
  let item=staff;
  for(let i=0;i<6;i++){
    const part=new Batch();
    const width=.52-i*.056,span=.56;
    part.cyl(i%2===0?red:white,[0,0,span/2],width-.056,width,span+.033,[turn,0,0],10);
    const member=part.mesh(enamel());
    if(i!==0)member.position.z=span;
    chain.push(member);item.add(member);item=member;
  }
  animate.push(t=>{
    staff.rotation.y=bearing+.093*power*Math.sin(t*3.36);
    chain[0].rotation.x=.08+(1-power)*1.23;
    for(let i=1;i<chain.length;i++){
      const k=t*(3.71+power*4.01)-i*1.44;
      chain[i].rotation.x=.045*(1-power)+.084*power*Math.sin(k);
      chain[i].rotation.y=Math.cos(k-.3)*.106*power;
    }
  });
}
function boat(prop,root,animate){
  const g=new Batch(),l=new Batch(),set=pivot(new T.Group(),prop);
  if(prop.kind==="boat"){
    const shade=["#256aae","#b22628","#e59336","#37758d","#208585","#e95831"][prop.paint];
    g.cyl(shade,[0,.24,0],1.05,.56,.69,null,7);
    g.cyl(white,[0,.54,0],1.07,1.02,.23,null,7);
    g.box(steel,[0,.84,.19],[.86,.57,.89]);g.box(white,[0,1.21,.23],[1.12,.23,1.02]);
    l.box("#fff0a8",[0,.91,.22],[.91,.23,.96]);
    g.rod(dark,[0,1,.45],[0,2.5,.45],.051);
    g.rod(white,[0,2.29,.44],[0,2.29,-.45],.037);
    l.ball("#ffe892",[0,2.53,.45],.11);
    g.box(white,[0,1.53,.26],[.43,.52,.48]);
    set.scale.z*=1.48;
  }else{
    g.cyl(brass,[0,.44,0],1.02,1.36,1.13,null,10);
    g.cyl(white,[0,1.59,0],.46,.62,1.33);
    g.cyl(red,[0,2.02,0],.51,.53,.37);
    g.rod(steel,[0,1.84,0],[0,3.44,0],.102);
    l.ball("#ffed98",[0,3.43,0],.31);
    for(const k of [-1,1]){
      g.box(steel,[k*.67,1.9,0],[1.13,.09,1.53],[0,0,k*.37]);
      g.box(blue,[k*.67,1.96,0],[1.11,.04,1.47],[0,0,k*.37]);
    }
  }
  set.add(g.mesh(enamel()),l.mesh(glow()));root.add(set);
  animate.push(t=>{
    set.position.y=prop.h+.125*Math.cos(t*1.07+prop.phase);
    set.rotation.z=.072*Math.sin(t*1.39+prop.phase);
  });
}
function mast(g,l){
  for(let j=0;j<4;j++){
    const t=j*turn,x=Math.sin(t),z=Math.cos(t),col=j%2?steel:white;
    g.rod(col,[x,-1,z],[0,7.22,0],.082,5,.042);
    for(let i=0;i<6;i++){
      const r=1-i*.129;
      g.rod(i%2?red:white,[x*r,i,z*r],[z*(r-.096),i+1,-x*(r-.096)],.033,4);
    }
  }
  g.rod(red,[0,5.88,0],[0,8.83,0],.113,6,.048);
  g.ball(white,[0,5.83,.66],[.57,.57,.25]);g.ball(white,[0,6.78,-.54],[.48,.48,.22]);
  l.ball("#ff613d",[0,8.91,0],.182);
}
export function architecture(world){
  const root=new T.Group(),build=new Batch(),lit=new Batch();
  const animate=[];
  for(const item of world.places){
    fixed(build,lit,item);
    if(item.kind==="windsock")streamer(item,world,root,animate);
    if(item.kind==="turbine")turbine(build,item,root,animate);
    if(item.kind==="boat"||item.kind==="float")boat(item,root,animate);
    if(item.kind==="mast")mast(build,lit);
  }
  transit(world,root,build,lit,animate);
  if(build.pos.length)root.add(build.mesh(enamel()));
  if(lit.pos.length)root.add(lit.mesh(glow()));
  return {root,tick(t){for(const fn of animate)fn(t)}};
}
