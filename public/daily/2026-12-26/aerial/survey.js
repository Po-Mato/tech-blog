import {profile,at} from "../terrain/section.js";
import {lerp,limit} from "../paint.js";
import {breeze} from "./journey.js";

// Draw a route in its own metre-independent space. Along increases from
// A to B, x points to the pilot's right. WebGL's -Z points along the route.
export const smooth=(a,b,s)=>{
  const u=limit((s-a)/(b-a));return u*u*(3-2*u);
};
export function bounds(tr,level){
  const unit=360/Math.max(10,tr.distance),length=tr.distance*unit;
  const width=tr.depth*unit,reach=tr.width*unit;
  const nx=level===2?368:level===1?264:level===0?180:106;
  const nz=Math.round(nx*reach/width/2)*2;
  return {nx,nz,unit,length,width,reach,pad:(reach-length)/2,dx:width/nx,dz:reach/nz};
}
const readAt=(p,read,x,z)=>{
  const {unit,length,tr}=p;
  return read(tr.locate((z-length/2)/unit,x/unit),true);
};
function stripe(p,read,z){
  const {nx,nz,dx,dz,width,pad,metres}=p;
  const row=z*dz-pad;
  let i=z*(nx+1);
  for(let x=0;x<=nx;x++,i++){
    const value=readAt(p,read,x*dx-width/2,row);
    if(!Number.isFinite(value))throw Error("Incomplete elevation tile");
    metres[i]=value;
  }
  if(z>nz)throw Error("Unexpected grid row");
}
function base(plan,read,level){
  const {tr}=plan;
  const b=bounds(tr,level),section=profile(tr,read);
  const {nx,nz}=b;
  const sky={...b,level,tr,section,metres:new Float32Array((nx+1)*(nz+1))};
  // Use a fixed reference independent of mesh quality and viewing device.
  let top=section.high,near=section.high;
  for(let z=0;z<=110;z++)for(let x=-32;x<=32;x++){
    const m=readAt(sky,read,x*b.width/64,z*b.reach/110-b.pad);
    top=Math.max(top,m);
    if(Math.abs(x)<=13&&z>=9&&z<=100)near=Math.max(near,m);
  }
  sky.top=top;
  sky.metresPerUnit=Math.max(270,top*.48+near*.52)/lerp(48,32,smooth(52,208,tr.distance));
  return sky;
}
function soften(s){
  // Larger stretches have relief details below the mesh step. Apply a
  // compact binomial filter to the scenic layer only, never to the section.
  const {nx,nz,metres,dx,unit}=s;
  const passes=Math.max(0,Math.min(7,Math.floor(.5+dx/unit*4.5)));
  if(passes===0)return;
  let a=metres,b=new Float32Array(metres.length);
  for(let p=0;p<passes;p++){
    for(let z=0,k=0;z<=nz;z++)for(let x=0;x<=nx;x++,k++){
      const w=x?k-1:k,e=x<nx?k+1:k;
      b[k]=(a[w]+2*a[k]+a[e])*.25;
    }
    for(let z=0,k=0;z<=nz;z++)for(let x=0;x<=nx;x++,k++){
      const u=z?k-nx-1:k,v=z<nz?k+nx+1:k;
      a[k]=(b[u]+2*b[k]+b[v])*.25;
    }
  }
}
function connect(s){
  const {nx,nz,metres,dx,dz,pad,width,metresPerUnit,section}=s;
  function sample(x,along){
    const a=limit((x+width/2)/dx,0,nx),b=limit((along+pad)/dz,0,nz);
    const u=Math.min(Math.floor(a),nx-1),v=Math.min(Math.floor(b),nz-1),i=u+(nx+1)*v;
    const row=i+nx+1;
    return lerp(lerp(metres[i],metres[i+1],a-u),lerp(metres[row],metres[row+1],a-u),b-v);
  }
  function height(x,z){return Math.max(0,sample(x,z))/metresPerUnit}
  return {...s,sample,height,value:t=>at(section,t)};
}
export function survey(plan,read,level=1){
  const core=base(plan,read,level);
  for(let i=0;i<=core.nz;i++)stripe(core,read,i);
  soften(core);return connect(core);
}
// Split preparation into slices. A route or date change can cancel the
// request without leaving a stale scene or blocking pointer events.
export async function prepare(plan,read,level,current){
  const core=base(plan,read,level);
  let start=performance.now();
  for(let i=0;i<=core.nz;i++){
    stripe(core,read,i);
    if(i%6===0&&performance.now()-start>18){
      await new Promise(resolve=>setTimeout(resolve,0));
      if(!current())return null;
      start=performance.now();
    }
  }
  soften(core);return connect(core);
}

export function subject(site,index,plan){
  const weather=index===1?null:plan.obs[index===0?0:1];
  const t=index===1?plan.mark:index===0?0:1;
  return {index,t,km:site.tr.distance*t,metres:site.value(t),station:weather,
    wind:weather?breeze(site.tr,weather):null};
}

// Level small foundations in the illustration only. Numeric profiles and
// aircraft paths use the original section and never pass through here.
export function footings(site,plots){
  const {nx,nz,dx,dz,width,pad,metresPerUnit}=site;
  const layer={...site,metres:site.metres.slice()};
  for(const {x,z,r,h,size,kind} of plots){
    if(h<=0||kind==="boat"||kind==="float")continue;
    const a=Math.floor((x+.5*width)/dx),b=Math.floor((z+pad)/dz);
    const spread=Math.ceil(r*1.31/Math.min(dx,dz))+2;
    const target=Math.max(.036*size,h)*metresPerUnit;
    for(let j=Math.max(0,b-spread);j<=Math.min(nz,b+spread);j++){
      for(let i=Math.max(0,a-spread);i<=Math.min(nx,a+spread);i++){
        const dist=Math.hypot(i*dx-width/2-x,j*dz-pad-z);
        const w=1-smooth(r*.66,r*1.25+dx*.6,dist);
        const k=i+j*(nx+1);
        layer.metres[k]=lerp(layer.metres[k],target,w);
      }
    }
  }
  return connect(layer);
}
