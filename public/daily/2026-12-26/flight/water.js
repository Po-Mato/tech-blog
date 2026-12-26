import * as T from "./engine.js";
import {mix} from "../paint.js";

const vertexShader='varying vec2 coord;\n'+
  'void main(){\n'+
  '  coord=vec2(position.x,-position.z);\n'+
  '  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);\n'+
  '}';
const fragmentShader=[
  "uniform float journey;",
  "uniform float time;",
  "uniform vec3 baseColor;",
  "uniform vec3 deepColor;",
  "uniform vec3 glimmer;",
  "uniform vec3 fogColor;",
  "uniform float sunSide;",
  "varying vec2 coord;",
  "void main(){",
  "  float d=coord.y+20.;",
  "  vec2 q=vec2(coord.x,mod(journey,16384.)+coord.y);",
  "  float perspective=1.-smoothstep(30.,140.,d);",
  "  float ribbon=sin(q.x*.54+3.*sin(q.y*.853+time))*.25+sin(q.y*2.45+q.x*.155+time)*.56;",
  "  float wave=sin(q.y*6.26+q.x*1.128+time+1.65*sin(q.x-q.y*.72+time*.54));",
  "  float r=.3*sin(q.x*1.232-q.y*.699+time*.631)+ribbon;",
  "  float spot=1.-smoothstep(.004,.132,abs(q.x/d-sunSide-r*.031));",
  "  float street=.34+.31*spot;",
  "  float glint=smoothstep(.67-.49*spot,.96,r)*perspective*smoothstep(.48,.94,wave);",
  "  vec3 col=mix(deepColor,baseColor,smoothstep(-2.,114.,d)+.061*r);",
  "  col=mix(col,glimmer,.072*spot+glint*street);",
  "  col=mix(col,fogColor,smoothstep(45.,217.,d));",
  "  gl_FragColor=vec4(col,1.);",
  "  #include <colorspace_fragment>",
  "}"
].join("\n");
export function water(scene,p){
  const base=p.ocean?mix(p.water,p.sky,.23):mix(p.water,p.shade,.4);
  const dark=mix(p.pine,base,p.ocean?.33:.56);
  const geo=new T.PlaneGeometry(430,273,1,1);
  geo.rotateX(-Math.PI*.5);geo.translate(0,-13.4,-113);
  const material=new T.ShaderMaterial({uniforms:{
    baseColor:{value:new T.Color(base)},deepColor:{value:new T.Color(dark)},
    glimmer:{value:new T.Color(p.sun)},fogColor:{value:new T.Color(p.fog)},
    journey:{value:0},time:{value:0},sunSide:{value:p.ocean?(p.sunset?.23:-.164):-.018}
  },vertexShader,fragmentShader});
  const surface=new T.Mesh(geo,material);
  scene.add(surface);
  return {
    update(distance,seconds){material.uniforms.journey.value=distance;material.uniforms.time.value=seconds*.766},
    dispose(){scene.remove(surface);material.dispose();geo.dispose()}
  };
}
