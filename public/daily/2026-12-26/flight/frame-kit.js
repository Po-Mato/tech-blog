// Local coordinates in model units. The pilot looks towards -Z. All hulls
// have the same control origin and fit the same flight camera envelope.
import * as T from "./engine.js";
import {Batch,enamel,glow,turn} from "./geometry.js";
import {TAU,mix} from "../paint.js";

export const ivory="#fff8e5",metal="#8faebf",dark="#0d2340",ink="#101d32";
export const port=s=>s<0?"#ff4c29":"#44ffbb";
export const meridian=[turn,0,0];
export const both=[-1,1];
export function assembly(ghost){
  const g=new Batch(),lights=new Batch(),root=new T.Group(),rotors=[];
  function rotate(mesh,point,axis,ratio){
    mesh.position.fromArray(point);
    root.add(mesh);rotors.push({mesh,axis,ratio});
  }
  function finish(){
    const material=ghost?new T.MeshBasicMaterial({color:0xbcf6ff,side:T.DoubleSide,opacity:.145,transparent:true,depthWrite:false}):enamel();
    root.add(g.mesh(material),lights.mesh(glow()));
    return {root,spin:phase=>{
      for(const {mesh,axis,ratio} of rotors)mesh.rotation[axis]=phase*ratio;
    }};
  }
  return {g,lights,root,ghost,rotate,finish};
}

// Nose to tail. Each ring gives Z, height of centre and lateral/vertical
// radii. A chine above 1 rounds off a flatter belly on boats and pontoons.
export function hull(g,sections,shade,center=0,n=20,chine=1){
  const rings=sections.map(([z,y,rx,ry])=>Array.from({length:n},(_,j)=>{
    const t=j*TAU/n,c=Math.cos(t),s=Math.sin(t);
    return [center+s*rx,y+ry*(c>=0?c:-Math.pow(-c,chine)),z];
  }));
  for(let i=1;i<rings.length;i++){
    const a=rings[i-1],b=rings[i];
    for(let j=0;j<n;j++){
      const k=(j+1)%n,cos=Math.cos((j+.5)*TAU/n);
      const paint=typeof shade==="function"?shade(i,cos,j):shade;
      g.quad(paint,a[j],b[j],b[k],a[k]);
    }
  }
  for(const face of [rings[0],rings.at(-1)]){
    for(let i=2;i<n;i++)g.triangle(dark,face[0],face[i-1],face[i],face===rings[0]);
  }
}

// Profile sections run from the root to each tip. The end of the chord is
// thin so that the control surfaces have a sharp edge even from the rear.
export function foil(g,sign,sections,stripes,lower,lip,vertical=false){
  const profile=(point)=>{
    const [span,height,start,finish,t]=point;
    const at=(along,thick)=>vertical?
      [sign*(height+t*thick),span,start+along*(finish-start)]:
      [sign*span,height+t*thick,start+along*(finish-start)];
    return [at(0,0),at(.038,.63),at(.28,1),at(.77,.54),at(1,.128),at(1,-.11),at(.28,-.61),at(.027,-.36)];
  };
  const stations=sections.map(profile);
  const flip=vertical?sign===1:sign===-1;
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i],tone=stripes[(i-1)%stripes.length];
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length;
      const paint=j===0||j===7?lip||tone:j===4?lower:j===5||j===6?(vertical?tone:lower):j===3?mix(tone,lower,.14):tone;
      g.quad(paint,a[j],a[k],b[k],b[j],flip);
    }
  }
  for(const ring of [stations[0],stations.at(-1)]){
    for(let j=2;j<ring.length;j++)g.triangle(lower,ring[0],ring[j-1],ring[j],(ring===stations[0])!==flip);
  }
}
export function glass(g,p,x,y,z,w,h,d){
  // One continuous canopy with a seal around the bottom and a pitched cross
  // beam. Intersecting ellipsoids shimmer along the glass edge in flight.
  const cols=28,rows=11;
  const point=(u,v)=>{
    const theta=u*TAU/cols,phi=v*1.706/rows;
    return [x+Math.sin(theta)*Math.sin(phi)*w,y+Math.cos(phi)*h,z+Math.cos(theta)*Math.sin(phi)*d];
  };
  for(let j=0;j<cols;j++){
    const forward=-Math.cos((j+.5)*TAU/cols);
    for(let k=0;k<rows;k++){
      const surface=mix(p.glass,dark,.05+.47*Math.pow(k/rows,2)+(forward<-.12?.17:0));
      const c=k>=rows-2?dark:k>=rows-3?p.accent:surface;
      const A=point(j,k),B=point(j,k+1),C=point(j+1,k+1),D=point(j+1,k);
      if(k===0)g.triangle(c,A,B,C);else g.quad(c,A,B,C,D);
    }
    g.rod(p.accent,point(j,9),point(j+1,9),.032,6);
    const lower=u=>[x+.81*(point(u,rows)[0]-x),y-.306*h,z+.83*(point(u,rows)[2]-z)];
    g.quad(p.accent,point(j,rows),lower(j),lower(j+1),point(j+1,rows));
    g.triangle(p.body,[x,y-.306*h,z],lower(j+1),lower(j));
  }
  const edge=t=>[x+w*.999*Math.sin(t),y+h*1.007*Math.cos(t),z+d*.09];
  for(let i=-9;i<9;i++)g.rod(p.accent,edge(i*Math.PI/18),edge((i+1)*Math.PI/18),.032,7);
  // Specular bands follow the actual surface, including the narrow nose.
  const shine=(u,v)=>point(u,v).map((n,i)=>[x,y,z][i]+(n-[x,y,z][i])*1.013);
  for(let i=0;i<3;i++)g.quad("#e1feff",shine(15+i,2),shine(15+i,2.69),shine(16+i,2.69),shine(16+i,2));
  g.quad("#c5f9ff",shine(9,2),shine(9,2.36),shine(12,2.36),shine(12,2));
}
export function fan(a,p,[x,y,z],radius,count,rate,shrouded=false){
  const {g,ghost,rotate}=a;
  const blades=new Batch(),r=radius;
  if(!ghost){
    for(let i=0;i<count;i++){
      const t=TAU*i/count;
      const point=(d,w,h)=>[(Math.sin(t)*d+Math.cos(t)*w)*r,(Math.cos(t)*d-Math.sin(t)*w)*r,h*r];
      const cuts=[[.09,.02,.036],[.47,.035,.094],[.85,shrouded?.14:.06,.062],[.944,shrouded?.19:.075,.052],[1,shrouded?.20:.08,.023]];
      const rows=cuts.map(([d,o,w])=>[point(d,o-w,-w*.5),point(d,o,w*.17),point(d,o+w,w*.48)]);
      for(let j=1;j<rows.length;j++){
        const a=rows[j-1],b=rows[j],edge=j>=3;
        blades.quad(edge?p.stripe:dark,a[0],b[0],b[1],a[1]);
        blades.quad(edge?ivory:metal,a[1],b[1],b[2],a[2]);
      }
    }
    const group=new T.Group();
    group.add(blades.mesh(enamel()));
    const wash=new T.Mesh(new T.CircleGeometry(r,44),new T.MeshBasicMaterial({
      color:0xacf4ff,transparent:true,opacity:shrouded?.056:.079,side:T.DoubleSide,depthWrite:false
    }));
    group.add(wash);
    rotate(group,[x,y,z],"z",rate);
  }
  g.cyl(metal,[x,y,z],r*.177,r*.158,r*.09,meridian,14);
  g.ball(p.stripe,[x,y,z-r*.055],[r*.153,r*.153,r*.201],null,16);
  g.ball(p.accent,[x,y,z-r*.215],r*.054);
}
export function beacon(g,[x,y,z],paint,scale=1){
  g.cyl(dark,[x,y,z],.054*scale,.072*scale,.105*scale);
  g.ball(paint,[x,y+.082*scale,z],[.063*scale,.088*scale,.063*scale]);
}
export function flake(g,x,y,z,r,paint,tilt=0){
  const point=(a,len)=>[x+Math.sin(a)*len*r,y+tilt*Math.sin(a)*len*r,z+Math.cos(a)*len*r];
  for(let i=0;i<6;i++){
    const a=i*TAU/6;
    g.rod(paint,[x,y,z],point(a,1),.059*r,6);
    for(const s of both)g.rod(paint,point(a,.53),point(a+s*.31,.77),.054*r,6);
  }
}
