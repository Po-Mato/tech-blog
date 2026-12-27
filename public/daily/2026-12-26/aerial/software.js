import {lerp,random,TAU} from "../paint.js";
import {aircraft} from "../flight/aircraft.js?v=9";
import {release} from "../flight/geometry.js";
import {architecture} from "./rigs.js";
import {visible} from "./places.js";
import {smooth} from "./survey.js";
import {aperture,buffer,mountains,models} from "./rasterizer.js";

// Paint the sky behind the depth buffer. Clouds are pinned to directions
// in space so a crop or a print shows the same pattern as the viewfinder.
function sky(c,world,frame,v){
  const {sx,sy,fx,fy,lens,width,height}=v;
  const {light,plan}=world;
  const {theme:t,dir,night}=light;
  const {pitch,yaw}=lens;
  const horizon=sy-fy*Math.tan(pitch);
  const rand=random(plan.seed);
  const angle=(a,h)=>{
    const sn=Math.sin(h),cs=Math.cos(h);
    const rx=-Math.sin(a)*cs,rz=-Math.cos(a)*cs;
    const d=-lens.back[0]*rx-lens.back[1]*sn-lens.back[2]*rz;
    if(d<.22)return null;
    return [sx+fx*(rx*lens.right[0]+rz*lens.right[2])/d,sy-fy*(rx*lens.high[0]+sn*lens.high[1]+rz*lens.high[2])/d,d];
  };
  // With destination-over the first layer drawn is closest to the viewer.
  if(night>.01){
    for(let i=0;i<1398;i++){
      const a=rand()*TAU,h=.05+rand()*.87,r=rand();
      const p=angle(a,h);if(!p)continue;
      c.globalAlpha=night*(.36+.43*r+.2*Math.sin(r*87+frame.clock*2));
      c.fillStyle="#dbefff";
      const size=fx*(.0005+.0018*r)/p[2];
      c.fillRect(p[0],p[1],size,size);
    }
  }
  c.globalAlpha=1;
  const sun=angle(light.angle,Math.asin(dir[1]));
  if(sun){
    const [x,y,d]=sun,r=fx*.041/d;
    c.fillStyle=t.sun;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
    const g=c.createRadialGradient(x,y,0,x,y,6*r);
    g.addColorStop(0,t.sun);g.addColorStop(.25,t.sun+"77");g.addColorStop(1,t.sun+"00");
    c.fillStyle=g;c.fillRect(x-6*r,y-6*r,r*12,r*12);
  }
  for(let i=0;i<90;i++){
    const a=rand()*TAU,h=.034+rand()*.272,r=.012+rand()*.049;
    for(let j=0;j<6;j++){
      const phase=rand()-.5,shift=rand()-.5;
      const p=angle(a+phase*r*5-frame.clock*.001,h+shift*r*.72);
      if(!p)continue;
      const [x,y,d]=p;
      if(x<-fx||x>width+fx||y<-fy*.4||y>height+fy*.4)continue;
      c.fillStyle=shift>-.28?t.cloud:t.cloudShade;
      c.globalAlpha=.37*(1-night*.78)*smooth(.023,.13,h);
      const color=c.fillStyle;
      c.save();c.translate(x,y);c.rotate(Math.sin(a-yaw)*.13);
      c.scale(fx*r/d,fy*r*(.19+h*.36)/d);
      const puff=c.createRadialGradient(0,0,0,0,0,1.23);
      puff.addColorStop(0,color);puff.addColorStop(.52,color+"e0");puff.addColorStop(1,color+"00");
      c.fillStyle=puff;c.fillRect(-1.24,-1.24,2.48,2.48);c.restore();
    }
  }
  c.globalAlpha=1;
  const g=c.createLinearGradient(0,horizon-fy*.62,0,horizon+fy*.07);
  for(const [at,col] of [[0,t.zenith],[.6,t.blue],[.821,t.veil],[.923,t.haze]])g.addColorStop(at,col);
  c.fillStyle=g;c.fillRect(0,0,width,height);
}
function grove(raster){
  const face=new Float32Array(18);
  const {triangle}=raster;
  return function plants(world,frame,v,view){
    const {light}=world;
    const {swatch:{trees,shade,snow,haze,rock},night}=light;
    const {lens:{high,right},sx,sy,fx,fy,width,height}=v;
    visible(world,view,(p,d,x,y,z)=>{
      if(d>110||d<2)return;
      const scale=p.size/d;
      const cx=sx+fx*(x*right[0]+z*right[2])/d;
      const base=sy-fy*(x*high[0]+y*high[1]+z*high[2])/d;
      const w=fx*scale*.29,h=fy*scale;
      if(cx<-w||cx>width+w||base<-h*.2||base>height+h*1.23||h<1)return;
      const fog=smooth(14,112,d);
      const col=p.kind===3?rock:trees;
      let layer=0;
      function tier(y,b,k,tone,tint){
        face[2]=face[8]=face[14]=(1+layer++*.002)/d;
        face[0]=cx-w*b;face[1]=base-y*h;face[6]=cx+w*b;face[7]=face[1];
        face[12]=cx;face[13]=base-h*k;
        for(let a=0;a<3;a++)face[a+3]=255*lerp(tone[a]*p.tint*tint,haze[a],fog);
        triangle(0,6,12,face,true);
      }
      if(p.kind===3){tier(-.14,1.8,.42,rock,1.16);return}
      tier(-.091,1,.78,col,.74);
      if(h>9)tier(.105,.89,.79,p.kind===2?shade:col,1.06);
      tier(.33,.78,1.01,col,.74);
      tier(.51,.608,1.05,p.kind?snow:shade,p.kind?.86-.18*night:1.04);
    });
  };
}

export function software(canvas){
  const raster=buffer(canvas),earth=mountains(raster),foliage=grove(raster),draw=models(raster);
  let town,craft,previous,finish;
  function render(world,skin,frame,v,w,h,region){
    if(previous!==world){
      if(town)release(town.root);
      town=architecture(world);previous=world;
    }
    if(skin!==finish){
      if(craft)release(craft.root);
      finish=skin;craft=aircraft(skin);
    }
    const apertureView=aperture(v,region,w,h);
    raster.begin(w,h);
    const {pos,pitch,heading,roll,spin}=frame.plane;
    craft.root.position.fromArray(pos);
    craft.root.rotation.set(pitch,heading,roll,"YXZ");craft.spin(spin);
    town.tick(frame.clock);
    earth(world,frame,apertureView);
    foliage(world,frame,apertureView,v);
    draw(town.root,world.light,apertureView);
    draw(craft.root,world.light,apertureView);
    raster.end(c=>sky(c,world,frame,apertureView));
  }
  function close(){
    if(town)release(town.root);
    if(craft)release(craft.root);
    town=craft=previous=finish=null;
  }
  return {render,close};
}
