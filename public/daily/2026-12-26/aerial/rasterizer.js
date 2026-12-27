// A small depth-buffer renderer for machines without WebGL 2. Draw the
// same triangles, aircraft joints, 4:3 crop and perspective as the GPU.
// Coordinates have a stride of six: screen x, y, 1/d and three colours.
import {lerp} from "../paint.js";
import {smooth} from "./survey.js";

export function aperture(v,region,width,height){
  const r=region||{x:0,y:0,w:v.w,h:v.h};
  return {
    sx:(v.w*.5-r.x)*width/r.w,sy:(v.h*.5-r.y)*height/r.h,
    lens:v.lens,fx:v.focal*width/r.w,fy:v.focal*height/r.h,width,height
  };
}
export function buffer(canvas){
  const c=canvas.getContext("2d",{alpha:true});
  let image,pixels,depth,w,h;
  function begin(width,height){
    if(width!==w||height!==h){
      canvas.width=w=width;canvas.height=h=height;
      image=c.createImageData(w,h);pixels=image.data;
      depth=new Float32Array(w*h);
    }else{pixels.fill(0);depth.fill(0)}
  }
  // Edge functions are evaluated at pixel centres. Use reciprocal depth
  // rather than a painter's sort: an arm, wing or tree can cross two faces.
  function triangle(a,b,d,v,flat=false){
    const az=v[a+2],bz=v[b+2],dz=v[d+2];
    if(az<=0||bz<=0||dz<=0)return;
    const ax=v[a],ay=v[a+1],bx=v[b],by=v[b+1],dx=v[d],dy=v[d+1];
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,dx)-.5));
    const x1=Math.min(w-1,Math.floor(Math.max(ax,bx,dx)-.5));
    if(x1<x0)return;
    const y0=Math.max(0,Math.ceil(Math.min(ay,by,dy)-.5));
    const y1=Math.min(h-1,Math.floor(Math.max(ay,by,dy)-.5));
    if(y1<y0)return;
    const abx=bx-ax,aby=by-ay,adx=dx-ax,ady=dy-ay;
    const area=abx*ady-aby*adx;
    if(area<.017&&area>-.017)return;
    const untilX=ady/area,untilY=-adx/area,nextX=-aby/area,nextY=abx/area;
    let e=(x0+.5-ax)*untilX+(y0+.5-ay)*untilY;
    let f=(x0+.5-ax)*nextX+(y0+.5-ay)*nextY;
    const red=v[a+3],green=v[a+4],blue=v[a+5];
    const rb=v[b+3]-red,gb=v[b+4]-green,bb=v[b+5]-blue;
    const rd=v[d+3]-red,gd=v[d+4]-green,bd=v[d+5]-blue;
    const zb=bz-az,zd=dz-az;
    for(let y=y0;y<=y1;y++,e+=untilY,f+=nextY){
      let u=e,s=f;
      let i=y*w+x0;
      for(let x=x0;x<=x1;x++,i++,u+=untilX,s+=nextX){
        if(u<-.000002||s<-.000002||u+s>1.000002)continue;
        const z=az+u*zb+s*zd;
        if(z<=depth[i])continue;
        depth[i]=z;
        const p=i*4;
        if(flat){
          pixels[p]=red;pixels[p+1]=green;pixels[p+2]=blue;
        }else{
          pixels[p]=red+u*rb+s*rd;pixels[p+1]=green+u*gb+s*gd;pixels[p+2]=blue+u*bb+s*bd;
        }
        pixels[p+3]=255;
      }
    }
  }
  function end(sky){
    c.putImageData(image,0,0);
    c.save();c.globalCompositeOperation="destination-over";
    sky(c);c.restore();
  }
  return {begin,triangle,end};
}

export function mountains(raster){
  let cache=new Float32Array(0);
  return function ground(world,frame,v){
    const {land,light}=world;
    const {points:p,albedo:rgb,layer,faces,top}=land;
    const {lens:{right,high,back,pos},sx,sy,fx,fy}=v;
    const {swatch:{haze,foam}}=light;
    if(cache.length<top*6)cache=new Float32Array(top*6);
    const {clock,plane}=frame;
    for(let i=0;i<top;i++){
      const a=i*3,b=i*6,x=p[a]-pos[0],y=p[a+1]-pos[1],z=p[a+2]-pos[2];
      const d=-back[0]*x-back[1]*y-back[2]*z;
      if(d<=.12||d>200){cache[b+2]=0;continue}
      const inv=1/d;
      cache[b]=sx+fx*inv*(right[0]*x+right[2]*z);
      cache[b+1]=sy-fy*inv*(high[0]*x+high[1]*y+high[2]*z);
      cache[b+2]=inv;
      const distance=Math.sqrt(x*x+y*y+z*z);
      const mist=smooth(16,123,distance);
      let lightness=0,shade=1;
      if(layer[a]<0){
        const wave=Math.sin(p[a]*.98+p[a+2]*1.6+.89*clock+Math.sin(p[a+2]*.41-.26*clock));
        lightness=.044*wave+.24*smooth(.977,1,wave)*(1-light.night*.75)+.22*smooth(-8,0,layer[a]);
      }
      const u=(p[a]-plane.pos[0])*.2,k=(p[a+2]-plane.pos[2])*.42;
      shade-=.27*Math.max(0,1-u*u-k*k);
      for(let j=0;j<3;j++){
        const value=rgb[a+j]*shade+lightness*foam[j];
        cache[b+3+j]=255*lerp(value,haze[j],mist);
      }
    }
    const {triangle}=raster;
    for(let i=0;i<faces.length;i+=3)triangle(faces[i]*6,faces[i+1]*6,faces[i+2]*6,cache);
  };
}

export function models(raster){
  const colors=new WeakMap();
  const face=new Float32Array(18);
  const project=new Float64Array(12);
  function linear(data){
    if(!colors.has(data)){
      colors.set(data,Uint8ClampedArray.from(data,n=>255*(n<=.0031308?12.92*n:1.055*n**(1/2.4)-.055)));
    }
    return colors.get(data);
  }
  return function render(base,light,view){
    const {lens:{right,high,back,pos},sx,sy,fx,fy}=view;
    const {swatch:{haze,key},dir,night}=light;
    const fogR=haze[0]*255,fogG=haze[1]*255,fogB=haze[2]*255;
    const {triangle}=raster;
    base.updateMatrixWorld(true);
    base.traverse(node=>{
      const a=node.geometry?.attributes;
      if(!a?.color||node.geometry.index||!node.visible)return;
      // Compose model-to-camera once for each rigid object. All moving
      // parts are rigid with uniform scale (motors, blades, windsock).
      const m=node.matrixWorld.elements;
      const scale=Math.hypot(m[0],m[1],m[2]);
      const nx=(m[0]*dir[0]+m[1]*dir[1]+m[2]*dir[2])/scale;
      const ny=(m[4]*dir[0]+m[5]*dir[1]+m[6]*dir[2])/scale;
      const nz=(m[8]*dir[0]+m[9]*dir[1]+m[10]*dir[2])/scale;
      for(let j=0;j<4;j++){
        const x=m[j*4]-(j===3?pos[0]:0),y=m[j*4+1]-(j===3?pos[1]:0),z=m[j*4+2]-(j===3?pos[2]:0);
        project[j]=(right[0]*x+right[2]*z)*fx;
        project[j+4]=-(high[0]*x+high[1]*y+high[2]*z)*fy;
        project[j+8]=-(back[0]*x+back[1]*y+back[2]*z);
      }
      const [xx,xy,xz,xt,yx,yy,yz,yt,zx,zy,zz,zt]=project;
      const pts=a.position.array,normal=a.normal.array,col=linear(a.color.array);
      const glowing=node.material.isMeshBasicMaterial;
      outer:for(let i=0;i<pts.length;i+=9){
        let depth=0;
        for(let j=0;j<3;j++){
          const k=i+j*3,x=pts[k],y=pts[k+1],z=pts[k+2],p=j*6;
          const d=zx*x+zy*y+zz*z+zt;
          if(d<.15||d>142)continue outer;
          face[p]=sx+(xx*x+xy*y+xz*z+xt)/d;
          face[p+1]=sy+(yx*x+yy*y+yz*z+yt)/d;
          face[p+2]=1/d;
          depth+=d;
        }
        if(Math.max(face[0],face[6],face[12])<0||Math.min(face[0],face[6],face[12])>view.width||
           Math.max(face[1],face[7],face[13])<0||Math.min(face[1],face[7],face[13])>view.height)continue;
        const fog=smooth(18,115,depth/3);
        const n0=(normal[i]+normal[i+3]+normal[i+6])/3;
        const n1=(normal[i+1]+normal[i+4]+normal[i+7])/3;
        const n2=(normal[i+2]+normal[i+5]+normal[i+8])/3;
        const facing=(face[6]-face[0])*(face[13]-face[1])-(face[7]-face[1])*(face[12]-face[0])>0?-1:1;
        const power=Math.max(0,facing*(nx*n0+ny*n1+nz*n2));
        const fill=glowing?1.05:.68+.134*facing*(m[1]*n0+m[5]*n1+m[9]*n2)/scale-.21*night;
        const direct=glowing?0:.405*power;
        face[3]=lerp(col[i]*(fill+key[0]*direct),fogR,fog);
        face[4]=lerp(col[i+1]*(fill+.065+key[1]*direct),fogG,fog);
        face[5]=lerp(col[i+2]*(fill+.139+key[2]*direct),fogB,fog);
        triangle(0,6,12,face,true);
      }
    });
  };
}
