import * as T from "../flight/engine.js";
import {assembly,motion,white,lamp,orange,gold,snow} from "../base/block.js";
import {scarlet,cream,navy,cyan,mail} from "./plaza.js";
import {envelope} from "./office.js";
import {gift} from "./parcels.js";

const feathers="#14284b",boot="#ff8b1d",mint="#00aa9f";
function guide(root,tick,main,x,z,yaw,size,side){
  const parent=new T.Group();
  parent.position.set(x,.065,z);parent.scale.setScalar(size);parent.rotation.y=yaw;
  root.add(parent);
  const kit=assembly(parent,true);
  const {b,lit,frame}=kit;
  b.ball(feathers,[0,1.63,0],[1.347,1.597,1.169],null,13);
  b.ball(white,[0,1.538,.722],[1.077,1.229,.574],null,12);
  b.ball(feathers,[0,3.293,.024],[1.477,1.37,1.348],null,14);
  for(const sign of [-1,1]){
    b.ball(boot,[sign*.717,.24,.521],[.611,.231,.797],[0,.361*sign,0],8);
    b.ball(white,[sign*.51,3.104,.941],[.693,.831,.482],null,10);
    b.ball(navy,[sign*.536,3.298,1.371],[.136,.213,.129],null,8);
    lit.ball(snow,[sign*.529-.046,3.388,1.48],.057,null,6);
    b.ball("#ff9475",[sign*.848,3.007,1.369],[.204,.105,.036],null,7);
    b.ball(main,[sign*1.341,3.541,.023],[.326,.497,.534],null,9);
  }
  b.ball(boot,[0,2.941,1.441],[.403,.168,.422],null,8);
  b.cyl(main,[0,2.369,0],1.274,1.249,.47,null,13);
  b.rounded(main,[side*.816,1.811,1.174],[.407,1.456,.281],.107,[0,0,.171*side]);
  b.ball(main,[0,4.267,-.131],[1.514,.791,1.484],[.077,0,0],13);
  b.cyl(navy,[0,4.096,0],1.437,1.482,.351,null,15);
  b.ball(navy,[0,3.954,.878],[1.261,.147,.881],null,11);
  b.box(gold,[0,4.349,1.334],[.758,.469,.131]);
  envelope(lit,0,4.349,1.425,.657,cream,navy);
  const wing=motion(kit.part,1.24*side,2.049,.03,({b})=>{
    b.ball(feathers,[0,-.813,.049],[.364,1.139,.538],[.199,0,0],9);
    b.ball(main,[0,-1.628,-.069],[.399,.586,.59],null,9);
    b.cyl(white,[0,-1.278,0],.439,.468,.233,null,8);
  });
  b.ball(feathers,[-1.129*side,1.671,.416],[.403,1.181,.418],[-.653,0,-.349*side],10);
  frame([-.796*side,1.278,1.092],.1*side);
  envelope(b,0,0,0,1.14,white,mail);
  const body=kit.finish();
  tick.push((t,{flight,view})=>{
    const fn=t*.867+side*1.338;
    const won=view.drop.points>=80&&flight.packet.landed;
    const cheer=won?Math.sin(10*t):Math.sin(fn*2);
    wing.rotation.z=side*(won?2.453+.489*cheer:1.879+.692*Math.sin(t*3.63));
    body.rotation.y=.201*Math.sin(fn);
    body.rotation.z=.058*cheer;
    body.position.y=won?Math.max(0,.629*cheer):.05+.074*Math.cos(fn);
  });
}
function cart(kit,x,z,yaw,s){
  const {b,frame}=kit;
  frame([x,0,z],yaw,s);
  b.rounded("#874331",[0,.727,0],[6.019,.621,3.311],.274);
  for(const v of [-1,1]){
    const y=v*1.299;
    b.rod(navy,[-3.478,.13,y],[3.273,.13,y],.114,7);
    b.rod(navy,[3.273,.13,y],[3.845,.664,y],.114,7);
    b.rod(navy,[3.845,.664,y],[3.563,1.058,y],.114,7);
    b.rod(navy,[3.563,1.058,y],[3.165,1.066,y],.114,7);
    for(const dx of [-2.31,-.003,2.31])b.box(orange,[dx,.448,y],[.194,.697,.19]);
  }
  for(const [i,[left,h,wrap]] of [[-1.782,1.044,mint],[.08,1.044,scarlet],[1.93,1.044,cyan],[-.69,2.724,navy],[1.147,2.724,mint]].entries()){
    frame([x+s*left*Math.cos(yaw),h*s,z-s*left*Math.sin(yaw)],yaw+Math.sin(i)*.277,s*.889);
    gift(kit,1,wrap);
  }
  frame();
}
function lampPost(kit,x,z,side){
  const {b,lit,frame}=kit;
  frame([x,.021,z],side*.217);
  b.cyl(navy,[0,.823,0],.425,.643,1.647,null,8);
  b.cyl(navy,[0,3.828,0],.186,.247,5.414,null,8);
  b.cyl(gold,[0,6.212,0],.719,.283,.624,null,8);
  lit.cyl(lamp,[0,7.016,0],.819,.637,1.312,null,8);
  b.cone(navy,[0,8.012,0],1.021,.781,8);
  b.cone(snow,[0,8.188,0],.947,.72,8);
  b.ball(gold,[0,8.534,0],.215,null,7);
  frame();
}
export function carriers(root,tick){
  guide(root,tick,mail,-20.602,-23.036,.332,1.203,-1);
  guide(root,tick,cyan,30.76,7.65,-.502,1.01,1);
  const kit=assembly(root);
  cart(kit,-24.908,-19.51,-.58,.872);
  cart(kit,34.72,6.163,-.19,.747);
  cart(kit,-32.366,5.328,.811,.977);
  for(const sign of [-1,1]){
    lampPost(kit,sign*12.116,-28.191,sign);
    lampPost(kit,sign*33.34,-12.835,sign);
    lampPost(kit,sign*29.41,13.181,sign);
  }
  kit.finish();
}
