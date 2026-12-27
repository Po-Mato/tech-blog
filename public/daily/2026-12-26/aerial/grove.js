import * as T from "../flight/engine.js";
import {limit} from "../paint.js";
import {visible} from "./places.js";

const vertexShader=`
attribute vec3 pigment;
varying vec3 shade;
uniform vec3 sunDir;
uniform vec3 glow;
uniform vec3 sky;
uniform float dark;
uniform float sunset;
void main(){
  vec4 there=instanceMatrix*vec4(position,1.);
  vec3 n=normalize(mat3(instanceMatrix)*normal);
  float lit=max(0.,dot(n,sunDir));
  float occ=.69+.29*smoothstep(.02,.86,position.y);
  float ice=smoothstep(.44,.95,pigment.r);
  float hue=.93+.11*sin(there.x*.375+there.z*.251);
  vec3 alb=pigment;
  alb*=vec3(.62,.82,.95)+lit*glow*.43;
  alb=mix(alb,glow*vec3(.99,.93,.85),ice*lit*.51);
  alb*=hue*occ*(1.-dark*.51);
  alb=mix(alb,vec3(.14,.17,.36),.15*sunset);
  float dist=length(there.xyz-cameraPosition);
  shade=mix(alb,sky,smoothstep(24.,142.,dist)*.83+min(.16,dist*.002));
  gl_Position=projectionMatrix*viewMatrix*there;
}`;
const fragmentShader=`
varying vec3 shade;
void main(){gl_FragColor=vec4(shade,1.);}
`;

// Small evergreen models with overhanging, snow-covered boughs. All faces
// are wound consistently. The canopy narrows as it meets the upper tier.
function evergreen(kind,far){
  const points=[],pigment=[];
  const color=rgb=>rgb.map(v=>v/255);
  function tri(c,a,b,d){
    points.push(...a,...b,...d);
    const [r,g,u]=color(c);pigment.push(r,g,u,r,g,u,r,g,u);
  }
  const n=far?4:6;
  const ring=(y,r,i,offset=0,fold=0)=>{
    const t=i*Math.PI*2/n+offset;
    const radius=r*(i%2===1?.92:1);
    return [Math.sin(t)*radius,y+(i%2===1?fold:0),Math.cos(t)*radius];
  };
  function taper(c,y,base,h,tip,turn=0,fold=0){
    for(let i=0;i<n;i++){
      const a=ring(y,base,i,turn,fold),b=ring(y,base,i+1,turn,fold),d=ring(h,tip,i,turn);
      tri(c,a,b,d);
      if(tip>0)tri(c,d,b,ring(h,tip,i+1,turn));
    }
  }
  if(kind===3){
    taper([87,107,144],-.45,.79,.23,.62);
    taper([194,223,255],.22,.66,.49,.37);
    taper([226,246,255],.49,.37,.59,0);
  }else{
    const spruce=[[10,57,76],[19,83,101],[29,106,121]];
    const white=[[80,142,157],[164,204,228],[227,245,251]];
    const needles=kind===2?white[1]:kind===1?white[0]:spruce[1];
    if(far){
      taper(spruce[0],-.14,.20,.72,0);
      taper(kind<1?spruce[1]:kind===1?white[0]:white[1],.24,.198,1.,0);
    }else{
      taper([56,51,75],-.17,.046,.44,.033);
      for(let k=0;k<3;k++){
        const y=[.09,.35,.57][k],r=[.245,.2,.145][k],top=[.68,.86,1.02][k];
        const turn=.45*k;
        taper(spruce[k],y,r,top,0,turn,.045);
        taper(k===2?white[kind]:needles,y+.085,r*.97,top+.02,0,turn,.084);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(points,3));
  geometry.setAttribute("pigment",new T.Float32BufferAttribute(pigment,3));
  geometry.computeVertexNormals();
  return geometry;
}

const budget=[1600,1500,1500,880,1690,1670,1670,550];
export function grove(world){
  const root=new T.Group();
  const {light}=world;
  const material=new T.ShaderMaterial({
    vertexShader,fragmentShader,side:T.DoubleSide,
    uniforms:{sunDir:{value:light.dir},glow:{value:light.swatch.key},sky:{value:light.swatch.haze},
      dark:{value:light.night},sunset:{value:light.warm}}
  });
  const groups=budget.map((number,i)=>{
    const m=new T.InstancedMesh(evergreen(i%4,i>=4),material,number);
    m.frustumCulled=false;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(m);return m;
  });
  function draw(v){
    for(const g of groups)g.count=0;
    visible(world,v,(tree,d)=>{
      const k=tree.kind+(d>63?4:0),g=groups[k];
      if(g.count>=budget[k])return;
      const {x,h,z,size,rot,kind}=tree;
      const height=size*limit((143-d)/25);
      const width=height*(kind===3?1.29:1.22);
      const a=Math.cos(rot)*width,b=Math.sin(rot)*width;
      const matrix=g.instanceMatrix.array,i=g.count++*16;
      matrix[i]=a;matrix[i+2]=b;matrix[i+5]=height;matrix[i+8]=-b;matrix[i+10]=a;
      matrix[i+12]=x;matrix[i+13]=h-.064;matrix[i+14]=-z;
    });
    for(const item of groups){
      const attr=item.instanceMatrix;
      item.visible=item.count>0;if(!item.visible)continue;
      attr.clearUpdateRanges();attr.addUpdateRange(0,item.count*16);attr.needsUpdate=true;
    }
  }
  return {root,draw};
}
