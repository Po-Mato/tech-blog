import * as T from "./engine.js";

// Build a single mesh per material for small, locally authored models. Reuse primitive
// vertices on the CPU instead of asking WebGL to issue a draw for each window or panel.
const templates=new Map();
const base=(id,fn)=>{
  if(!templates.has(id)){
    const geo=fn();
    const g=geo.index?geo.toNonIndexed():geo;
    templates.set(id,{xyz:g.attributes.position.array,normal:g.attributes.normal.array});
    if(g!==geo)geo.dispose();g.dispose();
  }
  return templates.get(id);
};
const p=new T.Vector3(),n=new T.Vector3(),scale=new T.Vector3(),axis=new T.Quaternion(),euler=new T.Euler();
const at=new T.Vector3(),up=new T.Vector3(0,1,0),col=new T.Color();
const a=new T.Vector3(),b=new T.Vector3();
const origin=[0,0,0];
export const turn=Math.PI*.5;
export class Batch{
  constructor(){
    this.pos=[];this.norm=[];this.rgb=[];
    this.pivot=origin;this.angle=0;this.size=1;this.cos=1;this.sin=0;
  }
  frame(center=origin,angle=0,size=1){
    this.pivot=center;this.angle=angle;this.size=size;
    this.cos=Math.cos(angle);this.sin=Math.sin(angle);return this;
  }
  vertex(x,y,z,nx,ny,nz,color){
    const {pivot:t,size:s,cos:c,sin:r}=this;
    this.pos.push(t[0]+s*(c*x+r*z),t[1]+s*y,t[2]+s*(c*z-r*x));
    this.norm.push(c*nx+r*nz,ny,c*nz-r*nx);this.rgb.push(color.r,color.g,color.b);
  }
  template(part,color,center,dimensions,rotation){
    if(rotation?.isQuaternion)axis.copy(rotation);
    else axis.setFromEuler(euler.set(rotation?.[0]||0,rotation?.[1]||0,rotation?.[2]||0,rotation?.[3]||"XYZ"));
    scale.fromArray(dimensions);at.fromArray(center);col.set(color);
    for(let i=0;i<part.xyz.length;i+=3){
      p.fromArray(part.xyz,i).multiply(scale).applyQuaternion(axis).add(at);
      n.fromArray(part.normal,i).divide(scale).normalize().applyQuaternion(axis);
      this.vertex(p.x,p.y,p.z,n.x,n.y,n.z,col);
    }
    return this;
  }
  box(color,center,dims,rot){
    return this.template(base("box",()=>new T.BoxGeometry(1,1,1)),color,center,dims,rot);
  }
  rounded(color,center,dims,radius=.08,rot,segments=1){
    const [w,h,d]=dims;
    return this.template(base("r"+[w,h,d,radius,segments],()=>new T.RoundedBoxGeometry(w,h,d,segments,radius)),color,center,[1,1,1],rot);
  }
  ball(color,center,radii,rot,count=12){
    const sizes=Array.isArray(radii)?radii:[radii,radii,radii];
    return this.template(base("ball"+count,()=>new T.SphereGeometry(1,count,Math.max(5,Math.round(count*.66)))),color,center,sizes,rot);
  }
  rock(color,center,dims,rot,detail=0){
    return this.template(base("stone"+detail,()=>new T.DodecahedronGeometry(1,detail)),color,center,dims,rot);
  }
  cyl(color,center,top,bottom,h,rot,count=10){
    const max=Math.max(top,bottom),t=top/max,b=bottom/max;
    const id="c"+[t.toFixed(3),b.toFixed(3),count];
    return this.template(base(id,()=>new T.CylinderGeometry(t,b,1,count)),color,center,[max,h,max],rot);
  }
  cone(color,center,r,h,count=6,rot){
    return this.cyl(color,center,0,r,h,rot,count);
  }
  rod(color,start,end,r,steps=7,tip=r){
    const v=new T.Vector3().fromArray(end),u=new T.Vector3().fromArray(start);
    const center=u.clone().add(v).multiplyScalar(.5).toArray();
    const length=v.sub(u).length();
    if(length<.001)return this;
    const q=new T.Quaternion().setFromUnitVectors(up,v.normalize());
    return this.cyl(color,center,tip,r,length,q,steps);
  }
  tube(color,center,radius,thickness,rot,arc=Math.PI*2,count=32){
    const s=thickness/radius;
    return this.template(base("tube"+[s.toFixed(4),count,arc.toFixed(4)],()=>new T.TorusGeometry(1,s,7,count,arc)),
      color,center,[radius,radius,radius],rot);
  }
  triangle(color,u,v,w,reverse=false){
    if(reverse)[u,v]=[v,u];
    a.set(v[0]-u[0],v[1]-u[1],v[2]-u[2]);b.set(w[0]-u[0],w[1]-u[1],w[2]-u[2]);
    a.cross(b).normalize();col.set(color);
    for(const s of [u,v,w])this.vertex(s[0],s[1],s[2],a.x,a.y,a.z,col);
    return this;
  }
  quad(color,u,v,w,z,reverse=false){
    this.triangle(color,u,v,w,reverse);this.triangle(color,w,z,u,reverse);return this;
  }
  geometry(){
    const geometry=new T.BufferGeometry();
    for(const [name,values] of [["position",this.pos],["normal",this.norm],["color",this.rgb]]){
      geometry.setAttribute(name,new T.Float32BufferAttribute(values,3));
    }
    geometry.computeBoundingSphere();return geometry;
  }
  mesh(material){
    return new T.Mesh(this.geometry(),material);
  }
}
export const solid=()=>new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
export const enamel=()=>new T.MeshPhongMaterial({vertexColors:true,shininess:26,specular:0x333342,side:T.DoubleSide});
export const glow=(more={})=>new T.MeshBasicMaterial({vertexColors:true,...more});
export function release(node,materials=true){
  const resources=new Set();
  node.traverse(obj=>{
    if(obj.geometry)resources.add(obj.geometry);
    if(obj.isInstancedMesh)resources.add(obj);
    if(materials&&obj.material){
      for(const m of [obj.material].flat()){
        resources.add(m);
        if(m.map)resources.add(m.map);
        if(m.alphaMap)resources.add(m.alphaMap);
      }
    }
  });
  for(const r of resources)r.dispose();
  node.removeFromParent();
}
export function spriteLabel(w,h,render){
  const surface=document.createElement("canvas");surface.width=w;surface.height=h;
  render(surface.getContext("2d"),w,h);
  const texture=new T.CanvasTexture(surface);texture.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  return mat;
}
