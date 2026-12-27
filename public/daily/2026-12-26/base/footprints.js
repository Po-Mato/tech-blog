import * as T from "../flight/engine.js";
import {turn} from "./block.js";
import {random,TAU} from "../paint.js";
import {treeSites} from "./village.js";
import {berth,heading} from "./landing.js";

// Ambient contact under the model, hand-laid paths and boot prints.
// This layer is static, only generated when the hardware view is built.
function canvas(root,x,z,w,h,y,scale,render){
  const layer=document.createElement("canvas");
  layer.width=Math.round(w*scale);layer.height=Math.round(h*scale);
  const c=layer.getContext("2d");
  c.translate(layer.width/2,layer.height/2);c.scale(scale,scale);
  c.translate(-x,-z);render(c);
  const map=new T.CanvasTexture(layer);map.colorSpace=T.SRGBColorSpace;
  const surface=new T.Mesh(new T.PlaneGeometry(w,h),
    new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  surface.rotation.x=-turn;
  surface.position.set(x,y,z);root.add(surface);
  return surface;
}
function stain(c,x,z,a,b,strength,angle=0,color="#092654"){
  c.save();
  c.translate(x,z);c.rotate(angle);c.scale(a,b);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color);g.addColorStop(.44,color+"bf");g.addColorStop(.76,color+"43");g.addColorStop(1,color+"00");
  c.globalAlpha=strength;c.fillStyle=g;c.fillRect(-1,-1,2,2);
  c.restore();
}
const pads=[
  [-8.89,-.32,7.42,4.865,0],[-3.4,-5.45,4.43,4.43,0],[1.83,-.59,5.14,4.09,.087],
  [10.71,-.53,5.49,4.5,-.22],[7.62,-6.19,6.9,2.58,-.59],[-12.14,-3.61,4.14,2.3,.48]
];
function outline(c,x,z,w,h,rotation){
  c.save();c.translate(x,z);c.rotate(-rotation);
  for(let i=0;i<26;i++){
    const t=i*.051+.06;
    c.globalAlpha=.043*(1-i/26);c.fillStyle="#0d3662";c.beginPath();
    c.roundRect(-w/2-t,-h/2-t,w+2*t,h+2*t,.41+t);c.fill();
  }
  c.restore();
}
export const poles=[[-4.71,1.42],[-.716,-2.683],[5.623,-2.287],[7.88,2.112],[13.105,-3.232]];
export function tracks(root){
  const r=random(814491);
  canvas(root,0,0,32,22,.009,38,c=>{
    for(let i=0;i<2300;i++){
      const x=27*r()-13.5,z=16*r()-8;
      c.fillStyle=i%2?"#6285b430":"#d9ecff52";
      c.beginPath();c.ellipse(x,z,.035+r()*.03,.018+.034*r(),r()*TAU,0,TAU);c.fill();
    }
    const steps=(x,z,endX,endZ,separation=.23)=>{
      const n=Math.max(2,Math.round(Math.hypot(x-endX,z-endZ)/separation));
      for(let i=0;i<n;i++){
        const t=(i+r()*.2)/n,dx=x+(endX-x)*t,dz=z+(endZ-z)*t;
        c.save();c.translate(dx,dz);c.rotate(Math.atan2(z-endZ,x-endX));
        c.fillStyle="#41658776";c.beginPath();c.ellipse(0,i%2?.068:-.068,.085,.044,.142*(r()-.5),0,TAU);c.fill();c.restore();
      }
    };
    steps(-3.4,-2.634,-3.51,.3);steps(-3.51,.3,-5.92,2.5);
    steps(-3.51,.3,-1.65,2.06);steps(-1.65,2.06,1.86,1.78);
    steps(1.86,1.78,5.4,2.44);steps(5.4,2.44,9.875,2.5);
    steps(4.92,1.935,4.8,-2.25);steps(4.8,-2.25,6.8,-4.52);
    for(const args of pads)outline(c,...args);
    for(const [x,z,h] of treeSites)stain(c,x,z,h*.43,h*.47,.436);
    for(const [x,z] of [...poles,[12.83,3.09],[5.64,1.46],[-11.55,-6.64],[-7.35,-7.46],[2.19,-5.71]]){
      stain(c,x,z,.77,.567,.423);
    }
    for(let i=0;i<110;i++){
      const z=r()>.54?7.99:-7.85,x=r()*24-12;
      stain(c,x,z,.9+r(),.63,.12);
    }
  });
  canvas(root,berth[0],berth[2],11,6,.119,35,c=>{
    const [x,,z]=berth;
    stain(c,x,z,3.11,1.49,.68,-heading);
    stain(c,x,z,.91,2.685,.65,-heading);
  });
  const glow=canvas(root,0,0,29,18,.022,20,c=>{
    for(const [x,z] of poles)stain(c,x,z,1.93,1.96,.89,0,"#ffac39");
    for(const [x,z] of [[-3.4,-2.76],[1.89,1.68],[10.21,1.42],[-9,2.34]]){
      stain(c,x,z,2.37,1.42,.96,0,"#ff8c22");
    }
  });
  glow.material.blending=T.AdditiveBlending;
  return s=>{glow.material.opacity=s.night*.94+s.warm*.41};
}
