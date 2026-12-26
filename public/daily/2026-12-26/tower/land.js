import {coast,borders} from "../outline.js";
import {columns,rows,density,west,north} from "../elevation.js";
import {project} from "../model.js";
import {canvasFor,grain,limit,random,TAU} from "../paint.js";

const tones={
  dark:["#0d2147","#164979","#449bc3","#285486","#356496","#457cb3","#76a9ce","#c8e3fc"],
  dawn:["#16386b","#1b618f","#54bee0","#387b99","#508fb1","#7aacc7","#c5d9ec","#ffeded"],
  day:["#104986","#207cad","#62d5df","#3a979c","#65acb2","#8bc6c7","#d7e9ef","#f5fcff"]
};
export const lighting=hour=>hour<6||hour>=20?"dark":hour<=8||hour>=17?"dawn":"day";
const pages=new Map();
const rgb=hex=>[1,3,5].map(x=>parseInt(hex.slice(x,x+2),16));
const shadeLevel=[0,18,23,24,34,60,103,175];
function scale(name){
  const palette=tones[name].map(rgb);
  return Array.from({length:256},(_,height)=>{
    const k=shadeLevel.findIndex(n=>n>=height);
    if(k<0)return palette.at(-1);
    if(!k)return palette[0];
    const a=shadeLevel[k-1],b=shadeLevel[k];
    return palette[k-1].map((p,i)=>p+(palette[k][i]-p)*(height-a)/(b-a));
  });
}
function texture(data,name){
  if(pages.has(name))return pages.get(name);
  const dest=canvasFor(columns,rows),frame=dest.createImageData(columns,rows);
  const colors=scale(name),pixels=frame.data,w=columns;
  for(let i=0;i<data.length;i++){
    const x=i%w,y=(i/w)|0,level=data[i],tone=colors[level];
    let light=0;
    if(level>=24&&x>3&&x<w-4&&y>3&&y<rows-4){
      const slope=(data[i+1]+data[i+w]-data[i-1]-data[i-w])*.05;
      const distance=(data[i+3]+data[i+3*w]-data[i-3]-data[i-3*w])*.013;
      light=.69*limit(slope,-1,1)+.31*limit(distance,-1,1);
      if(data[i+1]<24||data[i+w]<24)light-=.12;
      if(data[i-1]<24||data[i-w]<24)light+=.26;
    }else if(level===23&&(data[i+1]>=24||data[i-1]>=24||data[i+w]>=24||data[i-w]>=24)){
      light=.47;
    }
    pixels[i*4]=tone[0]+light*46;
    pixels[i*4+1]=tone[1]+light*42;
    pixels[i*4+2]=tone[2]+light*36;
    pixels[i*4+3]=255;
  }
  dest.putImageData(frame,0,0);
  if(pages.size>=2)pages.delete(pages.keys().next().value);
  pages.set(name,dest.canvas);
  return dest.canvas;
}
function geography(d,frame,name,grid){
  const {c}=d,{w,h,scaleX,scaleY,moveX,moveY}=frame;
  const colors=tones[name];
  d.box(0,0,w,h,d.linear(0,0,0,h,colors[1],colors[0]));
  c.save();
  c.translate(moveX,moveY);c.scale(scaleX,scaleY);
  if(grid){
    const [x,y]=project(west,north);
    const [x1,y1]=project(west+columns/density,north-rows/density);
    c.imageSmoothingEnabled=true;
    c.imageSmoothingQuality="high";
    c.drawImage(texture(grid,name),x,y,x1-x,y1-y);
  }else{
    const edge=new Path2D(coast);
    c.fillStyle=colors[3];c.fill(edge,"evenodd");c.strokeStyle=colors[2];c.lineWidth=.9/scaleX;c.stroke(edge);
    d.ellipse(...project(130.8986,37.4813),2,2,colors[4]);
  }
  c.setLineDash([3/scaleX,3/scaleX]);
  c.strokeStyle="#e5ffff2b";c.lineWidth=.76/scaleX;c.stroke(new Path2D(borders));
  c.restore();
}
function compass(d,x,y){
  const {c}=d;
  c.save();c.translate(x,y);
  d.ellipse(0,0,13,13,"#0b2445a3",0,"#c1eafb9c",1);
  for(let i=0;i<16;i++)d.at(0,0,1,TAU*i/16,()=>d.line("#edfcffbd",1,0,-13,0,i%4?-11:-9));
  d.shape("#fbffec",0,-9,-4,4,0,2);
  d.shape("#ffe16d",0,-9,0,2,4,4);
  c.textAlign="center";c.fillStyle="#fff";c.font="900 10px Frost,sans-serif";
  c.shadowColor="#092442";c.shadowBlur=3;c.fillText("N",0,-16);
  c.restore();
}
export function background(d,frame,hour,grid){
  const {c}=d,{w,h,points}=frame;
  const name=lighting(hour);
  geography(d,frame,name,grid);
  if(name==="dawn"){
    const x=hour<12?w:0;
    d.box(0,0,w,h,d.radial(x,0,w*.9,"#ffb8724f","#e98f8400"));
  }
  d.box(0,0,w,h,d.radial(w*.47,h*.4,Math.hypot(w,h)*.59,"#0d2c4000","#0d2c4022","#00173296"));
  d.box(0,0,w,h,name==="dark"?"#05183430":"#08234447");
  const spacing=w>550?64:44;
  for(let i=w/2%spacing;i<w;i+=spacing){
    d.line("#cbf6ff21",.8,i,0,i,h);
    for(let j=h/2%spacing;j<h;j+=spacing){
      d.line("#cbf6ff45",.9,i-2,j,i+2,j);d.line("#cbf6ff45",.9,i,j-2,i,j+2);
    }
  }
  for(let j=h/2%spacing;j<h;j+=spacing)d.line("#cbf6ff21",.8,0,j,w,j);
  const r=random(points[0].id);
  for(let i=0;i<w*h/740;i++){
    const x=r()*w,y=r()*h;
    d.ellipse(x,y,r()*.65+.25,.65,r()>.5?"#ffffff30":"#b3e9fc33");
  }
  grain(d,w,h,.029,61);
  for(const p of points){
    if(Math.hypot(p.a-p.x,p.b-p.y)<20)continue;
    c.setLineDash([2,3]);d.line("#c3f7ffbd",1.2,p.x,p.t,p.a,p.b);c.setLineDash([]);
    d.ellipse(p.a,p.b,2.7,2.7,"#e3fbff",0,"#0c4469",1);
  }
  const corners=[[28,36],[w-28,36],[w-28,h-27],[28,h-27]];
  const space=([x,y])=>Math.min(...points.map(p=>Math.hypot(x-p.x,y-p.y)));
  const best=corners.sort((a,b)=>space(b)-space(a))[0];
  if(space(best)>78)compass(d,...best);
}
