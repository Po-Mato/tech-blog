import {hash} from "./land.js";
import {smooth} from "./survey.js";
import {random,limit} from "../paint.js";

// Stylised miniature trees and rocks. Positions are decorative, not mapped
// vegetation. Hardware and fallback renderers share this placement list.
function patch(seed,x,z,scale){
  const a=x/scale,b=z/scale;
  const u=Math.floor(a),v=Math.floor(b);
  const l=smooth(0,1,a-u),m=smooth(0,1,b-v);
  return (hash(u,v,seed)*(1-l)+hash(u+1,v,seed)*l)*(1-m)+
    (hash(u,v+1,seed)*(1-l)+hash(u+1,v+1,seed)*l)*m;
}
export function shadow(world,x,z,length,width,alpha=.34){
  const {site,light,land}=world;
  const {dx,dz,pad,width:w,nx,nz}=site;
  const {albedo:c}=land;
  const ux=-Math.sin(light.angle),uz=Math.cos(light.angle);
  const extent=length+width;
  const a=Math.max(0,Math.floor((x+w/2-extent)/dx)),b=Math.min(nx,Math.ceil((x+w/2+extent)/dx));
  const u=Math.max(0,Math.floor((z+pad-extent)/dz)),v=Math.min(nz,Math.ceil((z+pad+extent)/dz));
  for(let j=u;j<=v;j++)for(let i=a;i<=b;i++){
    const rx=i*dx-w/2-x,rz=j*dz-pad-z;
    const depth=-(rx*ux+rz*uz),side=rx*uz-rz*ux;
    const taper=limit(1-depth/length,.0,1);
    const weight=limit(1-Math.abs(side)/(width*(.56+.44*taper)));
    const power=weight*taper*smooth(-width,0,depth)*alpha;
    if(power<.015)continue;
    const index=(i+j*(nx+1))*3;
    c[index]*=1-power;c[index+1]*=1-power*.82;c[index+2]*=1-power*.43;
  }
}

export function grow(world,clearings=[]){
  const {site:s,plan,light}=world;
  const seed=plan.seed,rand=random(seed+9217);
  const trees=[],rocks=[];
  const spacing=2.02;
  const half=s.width*.45;
  const urban=plan.biome==="cities";
  const treeline=plan.biome==="volcano"?.74:.965;
  let serial=0;
  for(let row=-s.pad+14;row<s.length+s.pad-13;row+=spacing){
    for(let col=-half;col<=half;col+=spacing){
      const x=col+rand()*spacing*.9,z=row+rand()*spacing*.9,h=s.height(x,z);
      const absolute=s.sample(x,z);
      if(h<=.18||absolute<1)continue;
      const cover=absolute/Math.max(340,s.top);
      const rough=patch(seed+41,x,z,23.8)*.55+patch(seed+10,x,z,6.9)*.33+rand()*.12;
      const area=patch(seed+15,x,z,55);
      const height=limit(cover,0,1);
      const shift=urban?.10:0;
      if(rough<.27+shift&&rand()>.025)continue;
      const slope=Math.max(Math.abs(s.height(x+1,z)-s.height(x-1,z)),Math.abs(s.height(x,z-1)-s.height(x,z+1)))*.5;
      const snow=limit(.12+smooth(light.snowline-.35,light.snowline+.06,height)*.8+area*.22);
      const makeRock=cover>=treeline||slope>.76||rough<.25;
      if(makeRock&&rand()>.14)continue;
      if(!makeRock&&rand()>.65*(1-.60*shift)*smooth(.27+shift,.59+shift,rough)*(1-smooth(.63,1.10,height)*.67))continue;
      if(world.passage&&!world.passage.away(x,z,1.3))continue;
      if(clearings.some(p=>(p.x-x)**2+(p.z-z)**2<p.r**2))continue;
      const size=(1.01+rand()*2.08)*(1-.24*height)*(.87+.34*area);
      const rot=rand()*6.28;
      const kind=rand()<snow?(snow>.67?2:1):0;
      const tint=.84+rand()*.25;
      if(makeRock){
        const scale=size*(.3+rand()*.48);
        rocks.push({x,h,z,size:scale,rot,tint,kind:3,id:serial++});
      }else{
        trees.push({x,h,z,size,rot,tint,kind,id:serial++});
        shadow(world,x,z,size*(light.warm*1.04+1.31),.65+size*.28,.40);
      }
    }
  }
  return {trees,rocks};
}
