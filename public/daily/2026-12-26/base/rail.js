import {assembly,motion,turn,red,snow,trim,dark,glass,iron,line,gold,white,lamp} from "./block.js";
import {position,circuit,consist,truck} from "./track.js";

function car(parent,index){
  const {part,b,dim,lit,finish}=assembly(parent,true);
  b.box(dark,[0,.419,0],[.844,.267,2.68]);
  b.box(trim,[0,.25,0],[.47,.17,2.99]);
  for(const sign of [-1,1]){
    for(const end of [-1,1]){
      b.cyl(dark,[sign*.29,.283,truck*end],.191,.191,.14,[0,0,turn],9);
      b.cyl(iron,[sign*.386,.283,truck*end],.11,.11,.11,[0,0,turn],7);
    }
  }
  b.rounded(red,[0,.959,0],[1.077,.994,2.794],.148);
  b.rounded(snow,[0,1.49,0],[1.086,.266,2.81],.131);
  b.rounded(snow,[0,.876,0],[1.09,.117,2.81],.058);
  b.box(gold,[0,.642,0],[1.085,.096,2.787]);
  b.box(iron,[0,1.66,-.413],[.721,.123,.652]);
  b.box(snow,[0,1.74,-.39],[.7,.05,.63]);
  for(const side of [-1,1]){
    for(let j=0;j<4;j++){
      const at=(j-1.5)*.636;
      b.box(trim,[side*.53,1.174,at],[.06,.423,.557]);
      dim.box(j%3===0?lamp:"#f6d896",[side*.566,1.176,at],[.041,.329,.452]);
      b.box(dark,[side*.58,1.3,at],[.053,.032,.474]);
      if(j===2){
        b.box(glass,[side*.55,.763,at],[.04,.453,.46]);
        b.box(trim,[side*.579,.847,at],[.058,.994,.036]);
        b.box(iron,[side*.58,.434,at],[.164,.092,.562]);
      }else{
        const pose=(j+index*3+(side<0?1:0))%4;
        if(pose!==2){
          const x=side*.593,z=at+(pose-1)*.05;
          b.ball(pose===1?"#b33827":glass,[x,1.051,z],[.027,.063,.115],null,6);
          b.ball("#a76c4c",[x,1.131,z],[.023,.076,.075],null,6);
          b.box(pose===1?red:trim,[x,1.19,z],[.054,.068,.149]);
        }
      }
    }
    if(index===0&&side===1){
      b.rounded(red,[0,.867,1.39],[1.024,.969,.344],.129);
      b.rounded(dark,[0,1.1,1.55],[.89,.478,.191],.079);
      for(const a of [-1,1])dim.box("#ffe197",[.193*a,1.093,1.655],[.321,.31,.044]);
      b.rounded(gold,[0,.699,1.562],[.943,.25,.174],.061);
      for(const a of [-1,1])lit.cyl(lamp,[.322*a,.701,1.658],.089,.089,.085,[turn],9);
      b.rod(red,[0,1.624,1.144],[0,1.85,1.144],.05,6);
      b.cyl(dark,[0,1.838,1.192],.124,.119,.254,[turn],9);
      lit.cyl(lamp,[0,1.838,1.34],.09,.09,.05,[turn],9);
      continue;
    }
    b.box(dark,[0,.926,side*1.425],[.721,.88,.076]);
    dim.box(glass,[0,1.114,side*1.486],[.573,.425,.062]);
    b.box(white,[0,.714,side*1.49],[.749,.118,.08]);
    if(index===2&&side===-1){
      for(const i of [-1,1])lit.cyl("#ff604f",[.32*i,.729,side*1.541],.086,.086,.062,[turn],8);
    }
  }
  if(index===1){
    for(const s of [-1,1]){
      b.rod(iron,[0,1.66,s*.18],[0,1.88,s*.42],.029,5);
      b.rod(iron,[0,1.88,s*.42],[0,2,s*.18],.029,5);
    }
    b.box(dark,[0,2,0],[.675,.057,.54]);
  }
  finish();
  return part;
}
export function train(parent,tick){
  const cars=[0,1,2].map(i=>car(parent,i));
  const connection=motion(parent,0,0,0,({b})=>b.box(dark,[0,.574,0],[.328,.242,1]));
  const links=[connection,connection.clone()];parent.add(links[1]);
  tick.push((t,s)=>{
    const poses=consist(t,s.track);
    poses.forEach(({x,z,yaw},i)=>{
      cars[i].position.set(x,0,z);
      cars[i].rotation.y=yaw;
      if(i>0){
        const prev=poses[i-1],tow=links[i-1];
        const a=prev.x-1.267*Math.sin(prev.yaw),c=prev.z-1.267*Math.cos(prev.yaw);
        const u=x+1.267*Math.sin(yaw),w=z+1.267*Math.cos(yaw);
        tow.position.set((a+u)/2,0,(c+w)/2);
        tow.rotation.y=Math.atan2(a-u,c-w);tow.scale.z=Math.hypot(a-u,c-w);
      }
    });
  });
}

export function platforms(parent){
  const {b,lit,frame,finish}=assembly(parent);
  for(let k=0;k<2;k++){
    const {x,z,yaw}=position(29.55+k*circuit/2);
    frame([x,0,z],yaw);
    b.box(trim,[-1.064,.21,0],[.708,.411,8.3]);
    b.box(line,[-1.064,.429,0],[.738,.118,8.36]);
    for(let i=0;i<11;i++)b.box(gold,[-.81,.505,(i-5)*.736],[.092,.04,.635]);
    for(const j of [-1,1]){
      b.cyl(iron,[-1.03,1.1,j*3.67],.046,.078,1.34,null,6);
      b.cyl(dark,[-1.03,1.72,j*3.67],.28,.28,.12,[0,0,turn],12);
      lit.cyl(j===1?"#52efab":"#ffbc4c",[-1.03,1.72,j*3.67],.196,.196,.151,[0,0,turn],12);
    }
  }
  finish();
}
