import * as T from "../flight/engine.js";
import {release} from "../flight/geometry.js";
import {dayPhase} from "./mesh.js";

const vertexShader=`
attribute vec3 pigment;
attribute vec2 surface;
varying vec3 albedo;
varying vec3 world;
varying vec2 field;
void main(){
  world=position;albedo=pigment;field=surface;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragmentShader=`
varying vec3 albedo;
varying vec3 world;
varying vec2 field;
uniform float phase;
uniform float time;
uniform float bands;
float ink(float value,float weight){
  float a=abs(fract(value+.5)-.5);
  float b=max(0.00001,fwidth(value));
  return (1.-smoothstep(b*weight,b*(weight+1.),a))*(1.-smoothstep(.23,.5,b));
}
void main(){
  float m=field.x;
  vec3 c=albedo;
  vec3 light=vec3(.25,.41,.68)+(vec3(.77,.59,.32)*phase);
  float fine=ink(m*.01,.08),bold=ink(m*.002,.23),marine=ink(m*.004,.04);
  float bevel=ink((world.y+6.3)*.48,.14);
  float belt=ink((world.y+6.3)*.15,.25);
  float coast=ink(m/1e5,.43);
  float corner=max(abs(world.x)/50.,abs(world.z)/31.);
  float bank=smoothstep(.994,1.,corner);
  if(field.y<.5){
    if(m<0.){
      float glow=.5+.5*cos(world.z*2.8+world.x*.54+time*.84+1.8*sin(world.x*.96+time*.31));
      glow*=.5+.5*cos(world.z*1.5-world.x*.44-time*.63);
      c+=vec3(.095,.135,.138)*pow(glow,4.)*phase;
      c+=vec3(.05,.085,.08)*marine*bands;
    }else{
      c*=1.+(.075*fine-.17*bold)*bands;
    }
    c=mix(c,vec3(.78,.98,1.),coast*.65);
    c+=vec3(.04,.14,.17)*bank;
  }else{
    c+=vec3(.05,.06,.09)*bevel+vec3(.03,.06,.07)*belt;
    c=mix(c,vec3(.24,.75,.88),1.-smoothstep(.025,.21,abs(world.y+6.3)));
  }
  c*=light;
  gl_FragColor=vec4(c,1.);
}`;

export function setLens(camera,view){
  const {w,h,fov,xOffset,yOffset,origin,focus}=view;
  camera.position.fromArray(origin);camera.lookAt(...focus);
  camera.aspect=w/h;camera.fov=fov;camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[8]=-2*xOffset/w;
  camera.projectionMatrix.elements[9]=2*yOffset/h;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.updateMatrixWorld();
}

export function volume(canvas){
  const gl=canvas.getContext("webgl2",{alpha:true,powerPreference:"low-power",antialias:true});
  if(!gl)return null;
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(21,1,1,520);
  const uniforms={phase:{value:.78},time:{value:0},bands:{value:1}};
  let active=null,land=null,width=0,height=0;
  function load(mesh){
    if(mesh===active)return;
    if(land)release(land);
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.BufferAttribute(mesh.coords,3));
    g.setAttribute("pigment",new T.BufferAttribute(mesh.colors,3));
    g.setAttribute("surface",new T.BufferAttribute(mesh.info,2));
    g.setIndex(new T.BufferAttribute(mesh.faces,1));
    const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,side:T.DoubleSide});
    land=new T.Mesh(g,mat);scene.add(land);active=mesh;
  }
  function render(mesh,view,clock,hour,lines,pixel=1){
    load(mesh);
    const w=Math.max(1,Math.round(pixel*view.w)),h=Math.max(1,Math.round(pixel*view.h));
    if(w!==width||h!==height){
      width=w;height=h;renderer.setSize(w,h,false);
    }
    uniforms.phase.value=dayPhase(hour);uniforms.time.value=clock;uniforms.bands.value=lines?1:0;
    setLens(camera,view);
    renderer.render(scene,camera);
  }
  function close(){
    if(land)release(land);
    renderer.dispose();
    if(!gl.isContextLost())renderer.forceContextLoss();
    active=null;land=null;
  }
  return {render,close};
}
