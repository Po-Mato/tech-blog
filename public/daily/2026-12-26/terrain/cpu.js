// Backup rasterizer for machines with no WebGL. It uses the same relief
// heights and perspective, including depth testing on the far side of a hill.
import {dayPhase} from "./mesh.js";

export function cpu(canvas){
  const c=canvas.getContext("2d",{alpha:true});
  let frame,depth,positions,previous;
  function render(mesh,view,clock,hour,lines,pixel=1){
    const ratio=Math.min(1.5,pixel,Math.sqrt(690000/(view.w*view.h)));
    const w=Math.max(1,Math.round(view.w*ratio)),h=Math.max(1,Math.round(view.h*ratio));
    const {coords,colors,faces,info,top}=mesh;
    const light=dayPhase(hour);
    const tintR=255*(.25+.77*light),tintG=255*(.41+.59*light),tintB=255*(.68+.32*light);
    const key=[w,h,lines,light,view.fov,view.xOffset,view.yOffset,...view.origin,...view.focus].join(",");
    if(previous?.mesh===mesh&&previous.key===key)return;
    previous={mesh,key};
    if(!frame||canvas.width!==w||canvas.height!==h){
      canvas.width=w;canvas.height=h;
      frame=c.createImageData(w,h);
      depth=new Float32Array(w*h);
    }
    const rgba=frame.data;
    depth.fill(0);rgba.fill(0);
    if(!positions||positions.length!==coords.length)positions=new Float32Array(coords.length);
    for(let k=0;k<coords.length;k+=3){
      const [x,y,z]=view.screen(coords[k],coords[k+1],coords[k+2]);
      positions[k]=x*ratio;positions[k+1]=y*ratio;positions[k+2]=1/z;
    }
    for(let f=0;f<faces.length;f+=3){
      const ia=faces[f]*3,ib=faces[f+1]*3,ic=faces[f+2]*3;
      const x0=positions[ia],x1=positions[ib],x2=positions[ic];
      const y0=positions[ia+1],y1=positions[ib+1],y2=positions[ic+1];
      const xLo=Math.max(0,Math.ceil(Math.min(x0,x1,x2)-.5)),xHi=Math.min(w-1,Math.floor(Math.max(x0,x1,x2)-.5));
      const yLo=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5)),yHi=Math.min(h-1,Math.floor(Math.max(y0,y1,y2)-.5));
      if(xLo>xHi||yLo>yHi)continue;
      const den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);
      if(Math.abs(den)<1e-6)continue;
      const ux=(y1-y2)/den,uy=(x2-x1)/den,vx=(y2-y0)/den,vy=(x0-x2)/den;
      const side=faces[f]>=top;
      const a=side?coords[ia+1]:info[faces[f]*2],b=side?coords[ib+1]:info[faces[f+1]*2],d=side?coords[ic+1]:info[faces[f+2]*2];
      const slope=Math.max(.001,Math.abs(ux*(a-d)+vx*(b-d))+Math.abs(uy*(a-d)+vy*(b-d)));
      const step=side?2.1:a<0?250:100;
      const visible=(lines||side)&&slope<step*.35;
      for(let y=yLo;y<=yHi;y++){
        const dx=xLo+.5-x2,dy=y+.5-y2;
        let u=ux*dx+uy*dy,v=vx*dx+vy*dy,index=y*w+xLo;
        for(let x=xLo;x<=xHi;x++,index++,u+=ux,v+=vx){
          const q=1-u-v;
          if(u< -1e-5||v< -1e-5||q< -1e-5)continue;
          const z=u*positions[ia+2]+v*positions[ib+2]+q*positions[ic+2];
          if(z<=depth[index])continue;
          depth[index]=z;
          const value=u*a+v*b+q*d+(side?6.3:0);
          const level=Math.round(value/step)*step;
          let mark=visible?Math.max(0,1-Math.abs(value-level)/slope)*(side?.061:.041):0;
          if(!side&&Math.abs(value)<slope*.55)mark+=.17;
          if(side&&Math.abs(value)<.15)mark+=.28;
          const i=index*4;
          rgba[i]=tintR*(u*colors[ia]+v*colors[ib]+q*colors[ic]+mark*.74);
          rgba[i+1]=tintG*(u*colors[ia+1]+v*colors[ib+1]+q*colors[ic+1]+mark);
          rgba[i+2]=tintB*(u*colors[ia+2]+v*colors[ib+2]+q*colors[ic+2]+mark);
          rgba[i+3]=255;
        }
      }
    }
    c.putImageData(frame,0,0);
  }
  function close(){frame=depth=positions=previous=null}
  return {render,close};
}
