import * as T from "../flight/engine.js";
import {Batch,glow,turn} from "../flight/geometry.js";

export const white="#fff9eb",snow="#f9fdff",ice="#a1dbf7",shade="#426485",red="#f54838",orange="#ff872b",gold="#ffbb3c";
export const dark="#142f4c",glass="#255679",trim="#2f6789",line="#c9ebff",teal="#00b6ae",mint="#8fecda",iron="#63778b";
export const lamp="#fff4ad",fire="#ff9d3d";
export {turn};

export function assembly(root,fast=false){
  const part=new T.Group();
  root.add(part);
  const b=new Batch(),lit=new Batch(),dim=new Batch();
  const frame=(point,yaw=0,scale=1)=>{
    for(const g of [b,lit,dim])g.frame(point,yaw,scale);
  };
  function finish(){
    const basic=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    function put(g,material,lights=false){
      if(!g.pos.length){material.dispose();return}
      const m=g.mesh(material);
      m.castShadow=!lights&&!fast;
      m.receiveShadow=!lights;
      part.add(m);
      g.pos=g.norm=g.rgb=null;
    }
    put(b,basic);
    put(lit,glow({side:T.DoubleSide}),true);
    const nightlight=glow({side:T.DoubleSide});
    nightlight.userData.dusk=true;
    put(dim,nightlight,true);
    return part;
  }
  return {part,b,lit,dim,frame,finish};
}
export function motion(parent,x,y,z,draw,yaw=0){
  const kit=assembly(parent,true);
  const {part}=kit;
  part.position.set(x,y,z);
  part.rotation.y=yaw;
  draw(kit);
  return kit.finish();
}
export function pylon(g,x,y,z,r,h,ink,cap=white,n=8){
  g.cyl(ink,[x,y+h*.5,z],r*.78,r,h,null,n);
  g.cyl(cap,[x,y+h,z],r*.85,r*.94,r*.6,null,n);
}
export function plate(g,color,origin,width,depth,dy=.08){
  g.rounded(color,origin,[width,dy,depth],Math.min(.06,dy*.48));
}
export function disk(g,color,x,y,z,radius,segments=24){
  for(let i=0;i<segments;i++){
    const a=i*Math.PI*2/segments,c=(i+1)*Math.PI*2/segments;
    g.triangle(color,[x,y,z],[x+Math.sin(a)*radius,y,z+Math.cos(a)*radius],[x+Math.sin(c)*radius,y,z+Math.cos(c)*radius]);
  }
}
export function gable({b},w,h,d,rise,wall,roof,cap=snow){
  for(const z of [-d/2,d/2])b.triangle(wall,[-w/2,h,z],[w/2,h,z],[0,h+rise,z],z<0);
  const a=Math.atan2(rise,w/2),len=Math.hypot(rise,w/2);
  for(const side of [-1,1]){
    const rotate=[0,0,-side*a],top=h+rise/2;
    b.box(roof,[side*w/4,top,0],[len+.43,.23,d+.5],rotate);
    b.rounded(cap,[side*(w/4+.055),top+.145,0],[len+.37,.19,d+.43],.089,rotate);
  }
}
export function pane({b,dim},x,y,z,w,h,active=true,yaw=0){
  const sn=Math.sin(yaw),cs=Math.cos(yaw);
  const point=(n,depth)=>[x+n*cs+depth*sn,y,z-n*sn+depth*cs];
  b.box(dark,point(0,0),[w+.12,h+.11,.09],[0,yaw,0]);
  (active?dim:b).box(active?lamp:glass,point(0,.052),[w,h,.035],[0,yaw,0]);
  if(w>.75)b.box(trim,point(0,.087),[.06,h+.05,.05],[0,yaw,0]);
  const sill=point(0,.063);sill[1]-=h*.5+.07;
  b.box(white,sill,[w+.26,.11,.18],[0,yaw,0]);
}
export function stripe(g,p,w,h,d,ink=white){
  const [x,y,z]=p;
  for(const s of [-1,1])g.box(ink,[x+s*w/2,y,z],[.055,h,d]);
  for(const s of [-1,1])g.box(ink,[x,y+s*h/2,z],[w+.055,.055,d]);
}
