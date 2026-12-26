import {draw} from "../paint.js";
import {at} from "./section.js";
import {pins} from "./overlay.js";

const label='520 12px Meter,Frost,sans-serif';
const muted="#b1cce1",bright="#fff";
export function canvasContext(canvas,sizing=null){
  const {w,h,pixel}=sizing||{w:canvas.clientWidth,h:canvas.clientHeight,pixel:Math.min(2,devicePixelRatio||1)};
  if(!w||!h)return null;
  const iw=Math.round(w*pixel),ih=Math.round(h*pixel);
  if(canvas.width!==iw||canvas.height!==ih){canvas.width=iw;canvas.height=ih}
  const c=canvas.getContext("2d");
  c.setTransform(iw/w,0,0,ih/h,0,0);
  c.clearRect(0,0,w,h);c.lineJoin=c.lineCap="round";c.font=label;c.textBaseline="middle";
  return {d:draw(c),w,h};
}
export function weatherChart(canvas,info,sizing){
  const frame=canvasContext(canvas,sizing);if(!frame)return;
  const {d,w,h}=frame;
  const {c,line,ellipse,box,round}=d;
  const left=31,right=w-12,top=11,bottom=h-24;
  const [lo,hi]=info.range;
  const step=hi-lo>190?100:hi-lo>100?50:hi-lo>40?25:10;
  const maximum=Math.ceil(hi/step)*step,minimum=Math.floor(lo/step)*step-(hi===lo?step:0);
  const x=i=>left+(right-left)*i/23,y=n=>bottom-(n-minimum)*(bottom-top)/(maximum-minimum);
  const active=info.current.hour;
  const tx=x(active);
  c.textAlign="right";c.fillStyle=muted;
  for(const n of [maximum,(maximum+minimum)/2,minimum]){
    const yy=y(n);
    if(n!==0)c.setLineDash([2.5,4]);
    line(n===0?"#94bfd8a1":"#9fcaf044",1,left,yy,right,yy);c.setLineDash([]);
    c.fillText((n<0?"−":"")+(Math.abs(n)/10).toFixed(n%10?1:0)+"°",left-6,yy,24);
  }
  if(maximum>0&&minimum<0)line("#94bfd878",1,left,y(0),right,y(0));
  box(tx-5,top-5,10,bottom-top+9,"#cfeeff0f");
  line("#dfecffb8",1,tx,top-6,tx,bottom+6);
  const names=["left","right"];
  for(const [i,site] of names.entries()){
    const color=pins[i];
    const points=[];
    let start=-1;
    const flush=()=>{
      if(!points.length)return;
      if(points.length>2){
        if(i)c.setLineDash([6,3]);
        line("#071a2eca",4,...points);line(color,2.25,...points);c.setLineDash([]);
      }else ellipse(points[0],points[1],2.2,2.2,color);
      points.length=0;
    };
    for(const [j,row] of info.series.entries()){
      const n=row[site];
      if(n==null){flush();if(start<0)start=j}
      else{
        if(start>=0){
          box(x(start)-3,bottom-4-i*5,Math.max(6,x(j-1)-x(start)+6),3,color+"62");start=-1;
        }
        points.push(x(j),y(n));
      }
    }
    flush();
    if(start>=0)box(x(start)-3,bottom-4-i*5,Math.max(6,right-x(start)+5),3,color+"62");
  }
  for(const [i,site] of names.entries()){
    const n=info.current[site];
    if(n==null)continue;
    const r=i?4.4:6;
    ellipse(tx,y(n),r,r,pins[i],0,"#07192e",1.7);
  }
  c.textAlign="center";c.fillStyle=muted;
  for(const i of [0,4,8,12,16,20,23]){
    if(Math.abs(x(i)-tx)>21)c.fillText(String(i).padStart(2,"0"),x(i),h-9);
  }
  round(tx-12,h-18,24,18,5,"#ceeefd");
  c.fillStyle="#052440";c.fillText(String(active).padStart(2,"0"),tx,h-9);
}

export function profileChart(canvas,land,t,sizing){
  const frame=canvasContext(canvas,sizing);if(!frame)return;
  const {d,w,h}=frame;
  const {c,line,ellipse,linear,shape}=d;
  const left=12,right=w-12,bottom=h-22,top=13;
  const {samples,high,low}=land.section;
  const max=Math.max(80,high),min=Math.min(0,low);
  const y=m=>bottom-(m-min)*(bottom-top)/(max-min),x=v=>left+v*(right-left);
  const shore=y(0),points=[];
  const count=Math.min(samples.length,Math.max(256,Math.ceil(w*3)));
  for(let j=0;j<count;j++){
    const u=j/(count-1);
    points.push(x(u),y(at(land.section,u)));
  }
  for(let i=0;i<=4;i++){
    const a=x(i/4);line("#a0d4ff28",1,a,top,a,bottom);
  }
  if(min<0)d.box(left,shore,right-left,bottom-shore,linear(0,shore,0,bottom,"#1a89bd9e","#0f477895"));
  line("#88d2ff7e",1,left,shore,right,shore);
  shape(linear(0,top,0,bottom,"#a5eae0bf","#3c929e99","#27536f88"),left,bottom,...points,right,bottom);
  line("#96ebeb",1.85,...points);
  c.fillStyle=muted;c.textAlign="left";c.fillText("A",left-4,h-8);
  c.textAlign="right";c.fillText("B",right+4,h-8);
  c.textAlign="center";
  for(const i of [.25,.5,.75])c.fillText((land.tr.distance*i).toFixed(1)+"km",x(i),h-8,(right-left)/4-8);
  const u=x(t),v=y(at(land.section,t));
  line(bright,1.35,u,4,u,bottom+1);
  ellipse(u,v,6,6,"#07203b",0,bright,1.5);
  ellipse(u,v,3.5,3.5,"#ff903d");
  ellipse(left,y(samples[0]),3.75,3.75,pins[0]);
  ellipse(right,y(samples.at(-1)),3.75,3.75,pins[1]);
}
