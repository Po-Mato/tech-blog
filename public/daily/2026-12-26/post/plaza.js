import {TAU,random} from "../paint.js";
import {assembly,turn,white,dark,snow,gold,ice,lamp,trim} from "../base/block.js";
import {corner} from "../base/track.js";
import {bull} from "./score.js";
import {radius} from "./fall.js";
import {apron,rim} from "./optics.js";

export const navy="#132b52",mail="#e13829",scarlet="#fa4133",cream="#ffeabe",cyan="#1697b4";
const jade="#006a6a";
const edge=(d,t)=>{
  const a=48+d,b=42+d,r=21+d,l=4*(a+b-2*r)+TAU*r;
  return corner(a,b,r,t*l);
};
export const road=t=>edge(-3.84,t);
function outline(d,y){
  return Array.from({length:136},(_,i)=>{
    const {x,z}=edge(d,i/136);
    return [x,y,z];
  });
}
function hoop(r,y,count=112,a=0){
  return Array.from({length:count},(_,i)=>{
    const angle=i*TAU/count+a;
    return [Math.sin(angle)*r,y,Math.cos(angle)*r];
  });
}
function wall(g,color,start,end,slant=0){
  const n=start.length;
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    const c=typeof color==="function"?color(i):color;
    g.quad(c,start[i],start[j],end[(j+slant)%n],end[(i+slant)%n]);
  }
}
function band(g,c,r1,r2,y,n){
  wall(g,c,hoop(r2,y,n),hoop(r1,y,n));
}
function floor(kit){
  const {b,lit}=kit;
  let last;
  const paper=[mail,white,"#186fbb",white];
  for(const [d,y,c,bright] of [
    [-.9,0,snow],[-.14,-.01,snow],[.07,-.33,"#c6ecff"],[.1,-.61,ice],[.07,-.83,navy],
    [.24,-.95,gold],[.24,-1.26,"#c36829"],[.02,-1.38,dark],[.02,-2.94,i=>paper[i%4]],
    [.14,-3.18,navy],[.12,-3.43,"#ffce6a"],[.1,-3.65,"#c45a25"],[-.19,-3.88,navy],
    [-.58,-4.12,"#69d6ff",true],[-1.3,-4.6,trim],[-2.9,-5,navy]
  ]){
    const row=outline(d,y);
    if(!last)for(let i=0;i<row.length;i++)b.triangle(c,[0,y,0],row[(i+1)%row.length],row[i]);
    else wall(bright?lit:b,c,last,row,typeof c==="function"?1:0);
    last=row;
  }
  for(const [w,y,c] of [[2.48,.023,"#beddf2"],[2.12,.053,"#75accc"],[2.01,.091,"#577f9e"],[1.85,.108,"#33537a"]]){
    wall(b,c,outline(-3.84-w,y),outline(-3.84+w,y));
  }
  for(let i=0;i<84;i++){
    const {x,z,yaw}=road(i/84);
    b.box(white,[x,.13,z],[.18,.034,1.67],[0,yaw,0]);
    if(i%2)continue;
    const p=edge(-1.19,i/84);
    b.cyl(navy,[p.x,.27,p.z],.321,.424,.59,null,7);
    lit.cyl(i%4?lamp:scarlet,[p.x,.711,p.z],.23,.28,.302,null,7);
    b.cyl(gold,[p.x,.919,p.z],.15,.33,.161,null,7);
  }
}

function target(kit){
  const {b,lit,frame}=kit;
  // All scored distances refer to the center of this snow target.
  const pads=[.005,5,10,15,20,25,radius,rim,rim+.32,rim+.64,rim+.78];
  const ink=["#fcfdff","#e7f7ff","#e0f1fe","#d6ecff","#d1e6f9","#cddef3","#a6cce0",navy,"#ffcd63",navy];
  for(let i=0;i<ink.length;i++)band(b,ink[i],pads[i],pads[i+1],apron);
  for(const i of [5,10,15,20,25,28]){
    const width=i===28?.163:.069;
    band(b,i===28?cyan:"#8eb7d5",i-width,i+width,.063,i===5?64:112);
  }
  for(let j=0;j<64;j++){
    const a=j*TAU/64;
    frame([0,0,0],a);
    for(const [r,c] of [[10,"#669dbd"],[20,"#6291b9"],[28,navy]]){
      if(r===10&&j%2)continue;
      const major=j%4===0;
      b.box(c,[0,.086,r-(major?.588:.27)],[major?.181:.089,.022,major?1.136:.56]);
    }
    if(j%4===0){
      for(let n=4.6;n<26;n+=1.89){
        b.box(j%16?"#b6d2ea":"#79a9c7",[0,.078,n],[.097,.019,.836]);
      }
    }
    if(j%8===0){
      const color=j===32?mail:j%16?"#3989a0":navy;
      b.triangle(color,[0,.114,28.78],[.9,.114,26.4],[0,.114,26.9]);
      b.triangle(j===32?scarlet:"#5fafd6",[0,.114,28.78],[0,.114,26.9],[-.9,.114,26.4]);
    }
    if(j%16!==0&&j%2===0){
      b.cyl(navy,[0,.265,rim+.47],.303,.417,.437,null,7);
      lit.cyl(j%4?lamp:mail,[0,.587,rim+.47],.254,.294,.249,null,7);
    }
  }
  frame();
  for(const [r,y,c] of [[3.9,.08,navy],[3.61,.099,snow],[3.19,.118,mail],[2.19,.139,snow],[1.43,.157,mail],[.806,.175,navy],[bull/100,.192,"#ffbb27"]]){
    b.cyl(c,[0,y-.015,0],r,r,.03,null,56);
  }
  lit.cyl("#fff2a3",[0,.205,0],.214,.224,.027,null,24);
  for(let i=0;i<2;i++)b.box(navy,[0,.223,0],[.147,.031,1.08],[0,turn*i,0]);
  // Red ticks outside the rings match the delivery seals printed on the card.
  for(let i=0;i<4;i++){
    frame([0,0,0],turn*i);
    b.box(scarlet,[0,.088,4.421],[1.992,.086,.272]);
    b.box(navy,[0,.146,4.81],[.186,.097,.98]);
  }
  frame();
}

export function pine(kit,r,scale,lights=false){
  const {b,lit}=kit;
  b.cyl("#694446",[0,.127,0],.072,.076,.249,null,6);
  b.rock("#b3dae7",[.082,.028,.03],[.389,.094,.32]);
  const color=scale>5?jade:"#19605c";
  for(let k=0;k<3;k++){
    const radius=.301-k*.049,h=.385+k*.191,rot=[0,.298*k,0];
    b.cone(color,[0,h,0],radius,.484,7,rot);
    b.cone(k===2?snow:"#e9f5ff",[0,h+.075,0],radius*.943,.459,7,rot);
    if(!lights)continue;
    for(let j=0;j<3;j++){
      const a=j*TAU/3+1.166*k;
      lit.rock([lamp,scarlet,"#79f9ea"][j],[.917*radius*Math.sin(a),h-.152,.917*radius*Math.cos(a)],[.043,.047,.042]);
    }
  }
  if(lights)lit.rock("#ffe689",[0,1.114,0],[.077,.098,.08],[0,r(),0]);
}
function trees(kit){
  const r=random(1201),{b,frame}=kit;
  const sites=[
    [14.9,-32,7.8],[19,-31,6.9],[20,-34.2,10.8],[31.2,-31.8,8.4],[34,-27,7.4],
    [36.9,-22.1,7.4],[32.48,-16.36,7.2],[35.35,-15.67,4.2],[38,-11.97,5.37],
    [32.2,-5.4,5.47],[33,5.3,4.96],[37.4,8.2,5.63],[34.8,11.4,6.51],
    [30.36,14.3,4.48],[32.1,15.7,4.02],[30.4,23.5,6.4],[22.8,24.2,4.6],
    [20.1,26.2,4.01],[17.4,30.81,5.97],[14.12,32.1,4.02],[10.1,32.9,3.02]
  ];
  for(const sign of [-1,1]){
    for(const [i,[x,z,h]] of sites.entries()){
      if(sign<0&&[4,8,9,16].includes(i))continue;
      if(sign>0&&[5,11,16].includes(i))continue;
      const size=h*(r()*.21+.897),side=sign*(x+r()*.66);
      frame([side,0,z+r()*.85],r()*TAU,size);
      pine(kit,r,size,i%4===0);
    }
    for(let i=0;i<36;i++){
      const a=(i+r()*.731)*Math.PI/36;
      const x=sign*30.3*Math.sin(a),z=30.3*Math.cos(a);
      if(Math.abs(x)<8&&z<0||Math.abs(z)<4&&x>0)continue;
      frame([x,0,z],-sign*a);
      b.rock(i%2?snow:"#dcf6ff",[0,.036,0],[r()*1.438+.5,.356+r()*.706,.361+r()*.377]);
    }
  }
  frame();
}
export function plaza(root){
  const kit=assembly(root,true);
  floor(kit);target(kit);kit.finish();
  const line=assembly(root);trees(line);line.finish();
}
