// A continuous patch with a cut edge around the outside. Colour represents
// relief, not temperature or vegetation. The sea surface stays level.
import {cap} from "./lens.js";
const tones=[
  [-5500,8,34,79],[-2500,13,65,126],[-1000,24,103,161],[-300,29,136,186],
  [-110,32,150,201],[-30,43,177,211],[-5,78,200,224],[-.15,136,225,232],
  [0,169,215,180],[40,109,187,150],[170,61,147,127],[380,41,118,121],
  [630,67,132,150],[870,123,164,180],[1030,187,209,211],[1310,221,232,237],[1800,253,254,254]
];
function pigment(m){
  let low=tones[0];
  for(let i=1;i<tones.length;i++){
    const high=tones[i];
    if(high[0]>=m){
      const t=cap((m-low[0])/(high[0]-low[0]),0,1);
      return [1,2,3].map(k=>low[k]+(high[k]-low[k])*t);
    }
    low=high;
  }
  return low.slice(1);
}
const hex=(r,g,b)=>[cap(r/255,0,1),cap(g/255,0,1),cap(b/255,0,1)];
const mix=(a,b,t)=>a+(b-a)*t;
function paint(land,i,x,z){
  const {ground,nx,nz,height}=land;
  const m=ground[i],dx=100/nx,dz=62/nz,stride=nx+1;
  const a=ground[x===0?i:i-1],b=ground[x===nx?i:i+1];
  const c=ground[z===0?i:i-stride],d=ground[z===nz?i:i+stride];
  const [r,g,blue]=pigment(m);
  if(m<0){
    const light=cap(((b-a)*.6+(d-c)*.3)*height/(dx+dz),-.08,.12);
    return hex(r*(1+light),g*(1+light),blue*(1+light));
  }
  const side=(Math.max(0,b)-Math.max(0,a))*height/(dx*2);
  const front=(Math.max(0,d)-Math.max(0,c))*height/(dz*2);
  const nd=(.77*side+.41*front+.71)/Math.sqrt(side*side+front*front+1);
  const valley=cap(((a+b+c+d)*.25-m)*height/(dx*.82),0,.66);
  const light=cap(.64+.57*nd-valley*.38,.24,1.39);
  const shadow=cap(1-light,0,1);
  return hex(r*light+shadow*9,g*light+shadow*24,blue*(.14+.86*light)+shadow*54);
}
export function tilesFor(land){
  const {nx,nz,ground,height}=land;
  const stride=nx+1,n=ground.length;
  const size=n+(nx+nz)*4+8;
  const coords=new Float32Array(size*3),colors=new Float32Array(size*3),info=new Float32Array(size*2);
  const faces=size>65535?new Uint32Array((nx*nz+2*(nx+nz))*6):new Uint16Array((nx*nz+2*(nx+nz))*6);
  let k=0,f=0;
  function add(x,y,z,color,m,side){
    const p=3*k;coords[p]=x;coords[p+1]=y;coords[p+2]=z;
    colors.set(color,p);info[2*k]=m;info[2*k+1]=side;
    return k++;
  }
  function quad(a,b,c,d){
    faces[f++]=a;faces[f++]=b;faces[f++]=d;faces[f++]=b;faces[f++]=c;faces[f++]=d;
  }
  for(let z=0;z<=nz;z++)for(let x=0;x<=nx;x++){
    const i=z*stride+x,m=ground[i];
    add((x/nx-.5)*100,Math.max(0,m)*height,(z/nz-.5)*62,paint(land,i,x,z),m,0);
    if(x<nx&&z<nz)quad(i,i+stride,i+stride+1,i+1);
  }
  const bottom=-6.6;
  function band(start,step,len,tint){
    for(let j=0;j<=len;j++){
      const i=start+j*step;
      const [x,y,z]=[coords[3*i],coords[3*i+1],coords[3*i+2]];
      const base=ground[i]<0?[14,74,116]:[51,99,126];
      const v=add(x,y,z,hex(...base.map(c=>c*tint)),ground[i],1);
      add(x,bottom,z,hex(9,29*tint,52*tint),ground[i],1);
      if(j)quad(v-2,v-1,v+1,v);
    }
  }
  band(0,1,nx,.78);band(nx,stride,nz,.83);
  band(n-1,-1,nx,1.09);band(n-stride,-stride,nz,1.15);
  if(k!==size||f!==faces.length)throw Error("Terrain mesh allocation mismatch");
  return {coords,colors,info,faces,top:n};
}
export function dayPhase(hour){
  return hour<6||hour>=20?.24:hour===6||hour===19?.42:hour===7||hour===18?.78:hour===8||hour===17?.91:1;
}
export function onPath(mesh,land,t){
  const {half,nx,nz}=land;
  const x=(t*2-1)*half;
  const s=(.5+x/100)*nx,i=Math.floor(s),k=((nx+1)*(nz/2)+i)*3+1;
  return [x,mix(mesh.coords[k],mesh.coords[k+3],s-i),0];
}
