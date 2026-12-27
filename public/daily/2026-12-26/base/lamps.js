import * as T from "../flight/engine.js";
import {random} from "../paint.js";
import {rgb} from "../aerial/season.js";
import {poles} from "./footprints.js";
import {position,circuit} from "./track.js";

const vertex=`
attribute vec3 data;
attribute vec3 tint;
uniform float pixels;
uniform float clock;
uniform float dusk;
uniform vec3 wind;
varying vec3 flash;
varying float fog;
void main(){
  vec3 p=position;
  fog=0.;
  float r=data.x;
  float phase=data.z;
  if(data.y<0.){
    float u=fract(clock*.34+phase);
    p+=wind*u*u+vec3(sin(phase*24.+u*5.2)*.21*u,2.62*u,cos(phase*52.+u*2.31)*.2*u);
    r+=u*1.47;
    fog=.66*sin(u*3.1415926);
    flash=tint;
  }else{
    float flashRate=phase<0.?(.51+.49*smoothstep(.2,.97,sin(clock*3.42))):(.95+.05*sin(phase+clock*1.43));
    flash=tint*flashRate*data.y*(.16+.89*dusk);
  }
  vec4 eye=modelViewMatrix*vec4(p,1.);
  if(data.y>=0.)eye.z+=min(.185,r*.124);
  gl_Position=projectionMatrix*eye;
  gl_PointSize=clamp(pixels*r/max(2.,-eye.z),1.,196.);
}`;
const fragment=`
varying vec3 flash;
varying float fog;
void main(){
  vec2 uv=gl_PointCoord*2.-1.;
  float l=dot(uv,uv);
  if(l>=1.)discard;
  float falloff=(1.-l)*(1.-l);
  float f=fog>0.?falloff*fog*.41:falloff*(.49*exp(-l*10.)+.38*exp(-l*3.05));
  gl_FragColor=vec4(flash,f);
}`;
export function lamps(root,progress){
  const coords=[],data=[],tint=[],randomize=random(511);
  function source(x,y,z,color,size,strength,phase=randomize()*8){
    coords.push(x,y,z);tint.push(...rgb(color));data.push(size,strength,phase);
  }
  for(const [x,z] of poles)source(x,2.269,z,"#ffc864",2.83,1.43);
  source(-3.4,1.783,-3.91,"#ffbc5a",2.62,.81);
  for(const i of [-1,1]){
    source(-8.89+i*3.59,1.66,2.06,"#ff9d37",2.34,1);
    if(i<0||progress.stamps.places)source(1.99+i*1.38,1.22,1.388,"#ffb138",2.74,.68);
    if(i<0||progress.gallery.count)source(10.34+i*1.418,1.41,1.58+i*.316,"#ff8c30",3.04,.78);
  }
  source(10.12,1.51,1.69,"#ffab41",2.92,1.21);
  source(12.83,4.91,3.09,"#ff5638",2.42,1.53,-1);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3+Math.PI/12;
    source(-3.4+2.18*Math.sin(a),6.035,-5.45+2.18*Math.cos(a),"#ffe595",1.765,.946);
  }
  for(let i=0;i<38;i++){
    const p=position(circuit*i/38);
    source(p.x+.91*p.n[0],.428,p.z+.91*p.n[1],i%2?"#ffc57e":"#b8f9ff",1.56,.85);
  }
  for(let i=0;i<23;i++)source(i-11,.202,3.09,i%3?"#6adbff":"#ffb01f",1.38,.72);
  for(let i=0;i<12;i++)if(progress.flight.stars[i])source(-10.45+1.891*i,.31,7.68,"#ffb95c",2.12,1.22);
  for(let i=0;i<15;i++)source(12.55,5.36,-1.147,"#d5f3ff",.37+randomize()*.2,-1,i/15);
  const geo=new T.BufferGeometry(),props={pixels:{value:1000},clock:{value:0},dusk:{value:0},wind:{value:new T.Vector3()}};
  geo.setAttribute("position",new T.Float32BufferAttribute(coords,3));
  geo.setAttribute("data",new T.Float32BufferAttribute(data,3));
  geo.setAttribute("tint",new T.Float32BufferAttribute(tint,3));
  const points=new T.Points(geo,new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:props,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  points.frustumCulled=false;points.renderOrder=3;root.add(points);
  return (v,t,s)=>{
    props.pixels.value=v.focal;props.clock.value=t;props.dusk.value=s.warm*.36+s.night;
    props.wind.value.set(s.east*s.strength*4.42,0,s.south*s.strength*4.42);
  };
}
