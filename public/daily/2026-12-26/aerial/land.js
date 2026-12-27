import {lerp,limit} from "../paint.js";
import {smooth} from "./survey.js";

export function hash(x,z,seed){
  const a=Math.imul((x+937)*1729^seed,0x5bd1e995);
  const b=Math.imul((z+803)*971^a,0x9e3779b9);
  return (Math.imul(b^b>>>16,0x94d049bb)>>>0)/4294967296;
}
function occlusion(s,x,y,z,dir){
  let sum=0;
  for(let d=2;d<34;d*=1.87){
    const h=s.height(x+dir[0]*d,z-dir[2]*d);
    const drop=(h-y)/d;
    sum=Math.max(sum,smooth(dir[1]-.18,dir[1]+.32,drop));
  }
  return 1-sum*.79;
}
export function landscape(s,plan,light){
  const {nx,nz,dx,dz,metres,pad,width,metresPerUnit}=s;
  const n=(nx+1)*(nz+1),stride=nx+1;
  const points=new Float32Array(n*3),albedo=new Float32Array(n*3);
  const layer=new Float32Array(n*3);
  const faces=n>=65536?new Uint32Array(nx*nz*6):new Uint16Array(nx*nz*6);
  const {swatch:c,dir,night,warm,snowline}=light;
  const y=i=>Math.max(0,metres[i])/metresPerUnit;
  for(let j=0,i=0,f=0;j<=nz;j++){
    const z=j*dz-pad;
    for(let k=0;k<=nx;k++,i++){
      const x=k*dx-width/2,h=y(i),m=metres[i];
      const r=hash(k,j,plan.seed);
      points[i*3]=x;points[i*3+1]=h;points[i*3+2]=-z;
      const west=y(k?i-1:i),east=y(k<nx?i+1:i);
      const north=y(j<nz?i+stride:i),south=y(j?i-stride:i);
      const vx=(west-east)/dx*.5,vz=(north-south)/dz*.5;
      const flat=1/Math.sqrt(1+vx*vx+vz*vz);
      const steep=1-flat;
      const pit=limit(((north+south+west+east)*.25-h)/dx,-.48,.48);
      const sky=occlusion(s,x,h,z,dir);
      const direct=flat*(dir[0]*vx+dir[1]+dir[2]*vz);
      const sun=limit(.19+.96*direct)*sky;
      const grain=r*.035-.017;
      const altitude=m/Math.max(280,s.top);
      const cover=altitude-steep*.74-pit*.17+.094*Math.sin(.27*x+.12*z)+.032*Math.sin(.6*x-.19*z)+grain;
      const white=smooth(snowline-.235,snowline+.02,cover);
      const stone=smooth(.12,.53,steep);
      const meadow=smooth(.67,.98,flat)*(.65+.35*Math.sin(.15*x+.3*z+plan.seed));
      const rim=limit(-pit*.63);
      const shadow=limit(.105+sun*.91+rim-pit*.24,.08,1);
      const frost=limit((.20+white*.64+altitude*.18)-pit*.23,.025,1);
      const rockLight=(.74+sun*.286)*(1-.55*pit)+grain;
      for(let channel=0;channel<3;channel++){
        let value;
        if(m<0){
          const a=lerp(c.ocean[channel],c.coast[channel],Math.exp(.029*m));
          value=lerp(a,c.deep[channel],smooth(15,490,-m));
        }else{
          const forest=lerp(c.trees[channel],c.grass[channel],meadow);
          const base=lerp(forest,c.rock[channel],stone);
          const shade=lerp(c.valley[channel],c.shade[channel],frost*.85);
          const skyTint=lerp(shade,base,.23+sun*.40);
          const lit=lerp(lerp(base,c.key[channel],frost*.46),c.snow[channel],white);
          const mid=lerp(skyTint,lit,shadow);
          const haze=limit(.10+.15*white+.092*h/45-pit*.07,.025,.24)*(1-night*.75);
          value=lerp(mid*rockLight,lerp(c.shade[channel],c.snow[channel],shadow),haze);
          value+=.034*warm*sun*c.key[channel]+.018*night*rim;
        }
        albedo[i*3+channel]=limit(value,.001,1);
      }
      layer[i*3]=m;layer[i*3+1]=white;layer[i*3+2]=sky;
      if(k<nx&&j<nz){
        const a=i,b=i+1,e=i+stride,d=e+1;
        if(Math.abs(metres[a]-metres[d])<Math.abs(metres[b]-metres[e])){
          faces[f++]=a;faces[f++]=b;faces[f++]=d;
          faces[f++]=a;faces[f++]=d;faces[f++]=e;
        }else{
          faces[f++]=a;faces[f++]=b;faces[f++]=e;
          faces[f++]=b;faces[f++]=d;faces[f++]=e;
        }
      }
    }
  }
  return {points,albedo,layer,faces,top:n};
}
