import * as T from "../flight/engine.js";
import {localPoint} from "./exposure.js";
import {limit,random,lerp} from "../paint.js";
import {rgb} from "./season.js";

// Particles are miniature illustration marks. They never participate in
// the exposure score. The direction is the "towards" vector (not FROM).
const tips=[[5.17,.43,.43],[5.12,1.60,-.43],[5.17,1.44,.21],[5.14,.96,.57],[5.16,.49,.59]];
const pinVertex=`
attribute vec3 hue;
attribute vec3 light;
uniform float pixels;
uniform float clock;
varying vec3 ink;
void main(){
  vec4 view=modelViewMatrix*vec4(position,1.);
  float d=-view.z;
  float linger=.9+.1*sin(clock*1.8+light.z);
  gl_PointSize=clamp(pixels*light.x/max(2.,d),1.,260.);
  ink=hue*light.y*(1.-smoothstep(50.,148.,d))*linger;
  gl_Position=projectionMatrix*view;
  gl_Position.z-=min(.12,light.x*.085)/max(1.,d)*4.3;
}`;
const pinFragment=`
varying vec3 ink;
void main(){
  vec2 q=gl_PointCoord*2.-1.;
  float d=length(q);
  float glow=exp(-d*5.0)+.32*exp(-dot(q,q)*12.);
  float ray=exp(-abs(q.x)*52.)+exp(-abs(q.y)*52.);
  float a=(glow+.16*ray)*(1.-smoothstep(.48,1.,d));
  gl_FragColor=vec4(ink,a);
}`;
const wakeVertex=`
attribute float weight;
attribute vec3 hue;
varying vec4 ink;
void main(){
  ink=vec4(hue,weight);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const wakeFragment=`
varying vec4 ink;
void main(){gl_FragColor=ink;}
`;
const mat=(vertexShader,fragmentShader,uniforms)=>new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
  vertexShader,fragmentShader,uniforms
});
const dynamic=array=>new T.BufferAttribute(array,3).setUsage(T.DynamicDrawUsage);
const coords=([a,b,c],s,t,u)=>[a+s,b+t,c+u];

function pins(world,uniforms){
  const {night,warm}=world.light;
  const points=Array(6).fill(0),paint=Array(6).fill(1),settings=[1.53,.77,.4,1.53,.77,.4];
  const n=.21+.31*warm+.77*night;
  const dot=(x,y,z,size,strength,color,phase)=>{
    points.push(x,y,z);paint.push(...rgb(color));settings.push(size,strength,phase);
  };
  for(const {x,h,z,size,phase,kind} of world.places){
    if(kind==="lighthouse")dot(x,h+6.68*size,-z,11*size,.67+n,"#ffe478",phase);
    if(kind==="mast")dot(x,h+8.96*size,-z,4.82*size,.76,"#ff7549",phase);
    if(kind==="windsock")dot(x,h+6.37*size,-z,2.24,.52,"#ffa952",phase);
    if(kind==="boat")dot(x,h+2.18*size,-z,2.54,.52,"#ffffbc",phase);
    if(kind==="float")dot(x,h+3.4*size,-z,3.35,.63,"#fff686",phase);
    if(kind==="hotel"||kind==="cabin"||kind==="tower"){
      const top=kind==="tower"?4.77:kind==="hotel"?1.83:1.03;
      dot(x,h+top*size,-z,8.77*size,n*.78,"#ff9856",phase);
    }
  }
  const geometry=new T.BufferGeometry();
  const field=dynamic(new Float32Array(points));
  for(const [i,hex] of ["#ff381b","#36ffe4"].entries())paint.splice(i*3,3,...rgb(hex));
  geometry.setAttribute("position",field);
  geometry.setAttribute("hue",new T.Float32BufferAttribute(paint,3));
  geometry.setAttribute("light",new T.Float32BufferAttribute(settings,3));
  const mesh=new T.Points(geometry,mat(pinVertex,pinFragment,uniforms));
  mesh.renderOrder=4;mesh.frustumCulled=false;
  return {mesh,move(a,b){
    field.array.set(a,0);field.array.set(b,3);field.needsUpdate=true;
  }};
}

// A camera-facing ribbon gives long, thin marks at high pixel density
// without relying on a browser's platform-specific line-width limits.
function strips(){
  const count=131;
  const pos=dynamic(new Float32Array(count*18)),color=dynamic(new Float32Array(count*18));
  const opacity=new T.BufferAttribute(new Float32Array(count*6),1).setUsage(T.DynamicDrawUsage);
  const geo=new T.BufferGeometry();let at=0;
  geo.setAttribute("position",pos);geo.setAttribute("hue",color);geo.setAttribute("weight",opacity);
  const mesh=new T.Mesh(geo,mat(wakeVertex,wakeFragment,{}));
  mesh.renderOrder=3;mesh.frustumCulled=false;
  function vert(p,x,y,z,hue,alpha){
    const i=at*3;
    pos.array[i]=p[0]+x;pos.array[i+1]=p[1]+y;pos.array[i+2]=p[2]+z;
    color.array.set(hue,i);
    opacity.array[at++]=alpha;
  }
  function trace(a,b,eye,width,tint,u,v){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],rx=eye[0]-a[0],ry=eye[1]-a[1],rz=eye[2]-a[2];
    const cx=dy*rz-dz*ry,cy=dz*rx-dx*rz,cz=dx*ry-dy*rx;
    const s=width/Math.max(.001,Math.hypot(cx,cy,cz));
    const x=s*cx,y=s*cy,z=s*cz;
    vert(a,x,y,z,tint,u);vert(a,-x,-y,-z,tint,u);vert(b,x,y,z,tint,v);
    vert(b,x,y,z,tint,v);vert(a,-x,-y,-z,tint,u);vert(b,-x,-y,-z,tint,v);
  }
  function end(){
    geo.setDrawRange(0,at);
    pos.needsUpdate=color.needsUpdate=opacity.needsUpdate=true;at=0;
  }
  return {mesh,trace,end};
}

const white=[.91,.98,1];
export function atmosphere(world){
  const root=new T.Group(),rand=random(world.plan.seed+6351);
  const uniforms={pixels:{value:430},clock:{value:0}};
  const lamps=pins(world,uniforms),lines=strips();
  root.add(lines.mesh,lamps.mesh);
  const motes=Array.from({length:82},()=>[rand()*88,rand()*50-25,rand()*46-15,rand(),rand()*16]);
  function draw(frame,paint,scale){
    const {plane,lens,clock,shot}=frame;
    const {wind}=shot;
    uniforms.pixels.value=scale;uniforms.clock.value=clock;
    const [dx,y,z]=tips[paint.frame];
    const left=localPoint(plane,-dx,y,z),right=localPoint(plane,dx,y,z);
    lamps.move(left,right);
    const cold=wind?.frost||0,motion=wind?.drift||0;
    const tint=rgb(paint.trail).map((v,i)=>lerp(v,white[i],.47+.33*cold));
    const intensity=.108+.27*cold+.145*motion;
    const velocity=wind?limit(wind.right/16,-1,1):0;
    for(const side of [-1,1]){
      let p=side===-1?left:right;
      const length=4.8+12.3*cold+motion*7;
      for(let i=0;i<19;i++){
        const t=(i+1)/19,s=t*length;
        const curl=t*t*3.6*velocity+.091*t*Math.sin(clock*1.89+side+s*.72);
        const climb=t*(.21*Math.cos(t*7.1-clock*2+side)+.31*side);
        const q=localPoint(plane,dx*side+curl,y+climb,z+s);
        const width=(.041+.14*t)*(.76+motion*.46);
        lines.trace(p,q,lens.pos,width,tint,intensity*(1-t+1/19)**1.9,intensity*(1-t)**1.9);
        p=q;
      }
    }
    if(wind?.force>0){
      const distance=Math.hypot(wind.right,wind.along)||1;
      const x=wind.right/distance,z=-wind.along/distance;
      const count=Math.round(9+65*motion+7*cold);
      for(let i=0;i<count;i++){
        const [forward,side,height,power,phase]=motes[i];
        const t=(forward+clock*(6+wind.force*1.28))%88-44,span=(.2+motion*1.17)*(.66+power*.77);
        const u=height+Math.cos(phase+t*.17)*.34;
        const spot=[x*t+z*side,plane.pos[1]+u,-shot.t*world.site.length+z*t-x*side];
        const ray=coords(spot,x*span,.07*Math.sin(phase+clock*.9),z*span);
        lines.trace(spot,ray,lens.pos,.028+.019*power,white,0,(.208+.192*power)*limit(1-t*t/1900));
      }
    }
    lines.end();
  }
  return {root,draw};
}
