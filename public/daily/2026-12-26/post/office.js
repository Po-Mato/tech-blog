import * as T from "../flight/engine.js";
import {TAU,limit} from "../paint.js";
import {assembly,motion,turn,gable,pane,pylon,white,snow,dark,gold,glass,lamp,orange} from "../base/block.js";
import {mail,scarlet,navy,cyan,cream,road} from "./plaza.js";

const brick="#8f3a35";
export function envelope(g,x,y,z,w,c=white,stroke=mail){
  g.box(c,[x,y,z],[w,w*.621,.097]);
  for(const a of [-1,1]){
    g.rod(stroke,[x+a*w*.436,y+w*.253,z+.06],[x,y-w*.063,z+.06],w*.029,5);
    g.rod(stroke,[x+a*w*.436,y-w*.245,z+.054],[x+a*w*.139,y+w*.025,z+.054],w*.018,4);
  }
}
function office(root,tick){
  const kit=assembly(root);
  const {b,frame,lit,dim}=kit;
  const z=-32.79,h=9.9,w=8.3,d=5.97;
  frame([0,0,z]);
  b.rounded(navy,[0,.583,0],[26.7,1.12,6.68],.29);
  b.rounded(snow,[0,1.131,0],[26.93,.415,6.915],.153);
  b.box(mail,[0,h/2,0],[w,h,d]);
  for(const v of [-1,1]){
    b.box(brick,[v*w*.463,h*.511,0],[.463,h,d+.29]);
    b.box(cream,[v*w*.405,h*.583,0],[.23,h*.85,d+.4]);
    b.box(dark,[v*2.5,3.1,d*.5],[.36,3.97,.39]);
    pane(kit,v*2.4,3.1,d*.5+.186,.925,2.21,true);
  }
  gable(kit,w+.23,h,d+.414,4.16,mail,navy);
  b.box(cream,[0,h+.03,d*.5+.277],[8.31,.41,.31]);
  b.box(cream,[0,5.06,d*.5+.118],[8.55,.4,.42]);
  b.rounded(brick,[0,3.12,d*.5+.128],[3.77,3.9,.41],.15);
  for(const v of [-1,1]){
    b.box(cyan,[v*.783,3.098,d*.5+.376],[1.49,3.64,.23]);
    dim.box(lamp,[v*.783,3.63,d*.5+.536],[1.07,1.95,.098]);
    b.box(gold,[v*.293,2.3,d*.5+.561],[.128,.43,.22]);
  }
  b.rounded(navy,[0,4.976,3.757],[5.41,.524,2.59],.205,[.115,0,0]);
  b.rounded(snow,[0,5.33,3.741],[5.56,.27,2.64],.123,[.115,0,0]);
  for(const [r,at,c] of [[2.302,3.17,navy],[2.097,3.326,gold],[1.872,3.481,white]]){
    (c===white?lit:b).cyl(c,[0,7.623,at],r,r,.189,[turn,0,0],32);
  }
  for(let k=0;k<12;k++){
    const a=TAU*k/12;
    b.box(navy,[1.567*Math.sin(a),7.623+1.567*Math.cos(a),3.602],[.104,k%3?.225:.414,.081],[0,0,-a]);
  }
  b.box(dark,[0,8.226,3.74],[.154,1.235,.087]);
  b.rod(gold,[0,7.623,3.83],[0,7.623,4.059],.214,9);
  const hand=motion(root,0,7.623,z+3.762,({b})=>{
    b.box(mail,[0,.489,0],[.237,1.14,.072]);
  });
  tick.push((t,s)=>{hand.rotation.z=-s.light.hour*TAU/12});
  envelope(lit,0,11.579,3.314,3.03,gold,navy);
  pylon(b,0,13.781,0,.119,3.78,navy,gold);
  b.ball(gold,[0,17.74,0],.264,null,8);
  b.box(mail,[1.26,16.837,0],[2.41,1.18,.153]);
  b.box(gold,[2.31,16.837,0],[.253,1.198,.157]);
  for(const sign of [-1,1]){
    frame([8.65*sign,.91,z]);
    b.box(cream,[0,3.259,0],[8.59,6.59,5.94]);
    b.box(mail,[0,2.013,0],[8.64,1.975,6.12]);
    b.box(brick,[0,5.681,0],[8.73,1.598,6.135]);
    b.box(gold,[0,4.997,3.11],[8.81,.193,.298]);
    for(let k=-1;k<=1;k++)pane(kit,k*2.537,3.402,3.12,1.63,2.267,true);
    for(let k=-1;k<=1;k++)lit.ball(lamp,[k*2.784,5.718,3.184],.236,null,6);
    frame([8.65*sign,.91,z],turn);
    gable(kit,6.09,6.372,8.727,1.863,mail,navy);
    b.box(brick,[0,7.65,-3],[1.251,3.87,1.21]);
    b.rounded(snow,[0,9.72,-3],[1.6,.417,1.483],.201);
  }
  kit.finish();
}

function cottages(root){
  const kit=assembly(root),{b,frame,lit}=kit;
  for(const [x,z,yaw,hue,r] of [
    [-27,-27.25,.465,cyan,1.05],[-35,-6.08,.986,mail,1.14],
    [27,-28,-.528,mail,.99],[36.48,-.21,-1.18,cyan,1.03],
    [-27.5,19.1,.89,cyan,.82],[26.69,18.16,-.745,scarlet,.859]
  ]){
    frame([x,0,z],yaw,r);
    b.rounded(dark,[0,.473,0],[7.83,.846,7.68],.381);
    b.box(hue,[0,3.274,0],[7.03,5.853,6.52]);
    b.box(cream,[0,4.71,0],[7.19,.56,6.77]);
    gable(kit,7.272,6.197,6.951,3.186,hue,navy);
    b.box(brick,[2.135,7.21,-.843],[1.126,3.85,1.078]);
    b.box(snow,[2.135,9.163,-.843],[1.28,.37,1.235]);
    b.box(navy,[0,2.476,3.317],[2.222,4.397,.29]);
    b.box(white,[0,2.474,3.437],[1.661,4.107,.26]);
    b.box(gold,[.555,2.729,3.61],[.178,.252,.19]);
    for(const a of [-1,1])pane(kit,a*2.294,3.443,3.304,1.443,2.576,true);
    envelope(lit,0,6.858,3.533,2.697,cream,navy);
    b.box(navy,[0,5.204,3.86],[7.644,.433,1.624], [.2,0,0]);
    b.box(snow,[0,5.517,3.86],[7.754,.301,1.661], [.2,0,0]);
  }
  kit.finish();
}

function vans(root,tick){
  for(const [i,c] of [scarlet,cyan,orange].entries()){
    const van=motion(root,0,0,0,({b,lit})=>{
      b.rounded(navy,[0,.882,0],[2.889,.931,5.525],.347);
      b.rounded(c,[0,2.248,-.981],[2.92,2.81,3.703],.213);
      b.rounded(white,[0,3.51,-.977],[2.967,.385,3.735],.167);
      b.rounded(c,[0,1.55,1.922],[2.802,1.637,2.063],.227);
      b.rounded(glass,[0,2.833,1.765],[2.665,1.416,1.872],.218);
      b.rounded(white,[0,3.362,1.598],[2.824,.329,2.132],.157);
      b.box(dark,[0,1.357,2.989],[1.217,.431,.088]);
      b.box(white,[0,.904,3.037],[2.47,.332,.167]);
      for(const side of [-1,1]){
        for(const z of [-1.794,1.962]){
          b.cyl(navy,[1.407*side,.692,z],.655,.655,.561,[0,0,turn],10);
          b.cyl(white,[1.707*side,.692,z],.309,.332,.118,[0,0,turn],10);
        }
        b.box(c,[side*1.302,2.727,2.465],[.141,1.249,.231]);
        lit.box(lamp,[side*.912,1.469,2.987],[.546,.438,.112]);
        lit.box("#ff6248",[side*.931,1.367,-2.863],[.391,.478,.142]);
        b.box(gold,[1.474*side,1.817,-1.087],[.095,.268,3.31]);
        b.box(white,[1.483*side,2.616,-1.087],[.109,1.021,1.629]);
        for(const q of [-1,1])b.rod(mail,[1.561*side,3.074,-1.087+q*.724],[1.561*side,2.594,-1.087],.065,5);
      }
      envelope(b,0,2.49,-2.934,1.73,mail,white);
    });
    tick.push(t=>{
      const step=t/31+.257+i/3;
      const pos=road(step);
      van.position.set(pos.x,.091,pos.z);
      van.rotation.y=pos.yaw;
    });
  }
}

function indicator(root,tick){
  const kit=assembly(root);
  const {b,lit,frame}=kit;
  const x=24.44,z=-19.276,y=11.93;
  frame([x,.04,z]);
  b.rounded(navy,[0,.488,0],[3.66,.967,3.64],.249);
  b.rounded(white,[0,1.053,0],[3.51,.226,3.56],.108);
  for(let i=0;i<9;i++){
    b.cyl(i%2?white:mail,[0,1.731+i*1.261,0],.224,.247,1.262,null,9);
  }
  b.cyl(gold,[0,y+.466,0],.295,.341,1.09,null,9);
  lit.ball(lamp,[0,y+1.177,0],.591,null,8);
  kit.finish();
  const top=new T.Group();
  root.add(top);top.position.set(x,y,z);
  const mast=motion(top,0,0,0,({b})=>{
    b.tube(navy,[0,0,1.247],1.247,.084,null,TAU,16);
    for(const u of [-1,1])for(const v of [-1,1]){
      b.rod(navy,[0,0,0],[u*.872,v*.872,1.247],.055,5);
    }
  });
  const length=1.39,links=[];
  let parent=mast;
  for(let i=0;i<5;i++){
    const part=motion(parent,0,0,i?length:1.247,({b})=>{
      b.cyl(i%2?white:scarlet,[0,0,length*.5],1.27-(i+1)*.137,1.27-i*.137,length+.081,[turn,0,0],12);
    });
    links.push(part);parent=part;
  }
  tick.push((t,{light:{bearing,force}})=>{
    top.rotation.y=force?bearing:0;
    const air=limit(force/10);
    mast.rotation.x=force?1.165-1.071*Math.sqrt(air):turn;
    for(const [i,v] of links.entries()){
      v.rotation.y=air*.067*Math.cos(t*6-i*1.11);
      v.rotation.x=force?.087*(1-air)+(.016+.101*air)*Math.cos(t*(3+air*6)-i):0;
    }
  });
}

export function township(root,tick){
  office(root,tick);cottages(root);indicator(root,tick);vans(root,tick);
}
