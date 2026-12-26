import {draw,TAU} from "../paint.js";
import {display} from "../model.js";
import {onPath} from "./mesh.js";
import {cap} from "./lens.js";

export const pins=["#ffe477","#62ffef"];
const ink="#071a2f";
const font=(w,s)=>w+" "+s+'px Frost,"Apple SD Gothic Neo",sans-serif';
const inside=(r,x,y,p=0)=>x>r.x-p&&x<r.x+r.w+p&&y>r.y-p&&y<r.y+r.h+p;
const stack=(a,b,p=0)=>a.x+a.w+p>b.x&&a.x<b.x+b.w+p&&a.y+a.h+p>b.y&&a.y<b.y+b.h+p;

function compass(d,angle,s){
  const {c,ellipse,line,shape}=d;
  d.at(30*s,33*s,s,0,()=>{
    ellipse(0,0,20,20,"#0616298f",0,"#b6e6ff78",1);
    for(let i=0;i<12;i++)d.at(0,0,1,i*TAU/12,()=>line("#b4edff9c",1,0,-19,0,-17));
    d.at(0,0,1,angle,()=>{
      shape("#f2fcff",0,-16,6,4,0,0,-6,4);
      shape("#87b7d6",0,14,5,6,0,2,-5,6);
    });
    c.fillStyle="#f8fdff";c.font=font(820,11);c.textAlign="center";c.fillText("N",Math.sin(angle)*25,-Math.cos(angle)*25+4);
  });
}

function options(dot,other,w,h,s,box,route){
  const [x,y]=dot,[ox,oy]=other;
  const W=box[0],H=box[1];
  const up=y-H-32*s,down=y+25*s,out=x<=ox?-1:1;
  const places=[
    [x,up,0],[x+out*W*.45,up,3],[x-out*W*.45,up,4],
    [x,down,9],[x+out*W*.5,down,11],[x-out*W*.5,down,12],
    [x+out*(W/2+23*s),y-H*.5,13],[x-out*(W/2+23*s),y-H*.5,15],
    [W*.5+7,7,29],[w-W*.5-7,7,29],[W*.5+7,h-H-7,29],[w-W*.5-7,h-H-7,29]
  ];
  return places.map(([u,v,rank])=>{
    const left=cap(u-W/2,6,w-W-6);
    const ceiling=left+W>=w-99?56:left<58*s?62*s:6;
    const r={x:left,y:cap(v,ceiling,h-H-30),w:W,h:H};
    const target=[cap(x,r.x+9,r.x+r.w-9),cap(y,r.y,r.y+r.h)];
    let cost=rank+Math.hypot(target[0]-x,target[1]-y)/s*.042;
    if(inside(r,x,y,12*s)||inside(r,ox,oy,14*s))cost+=160;
    if(stack(r,{x:0,y:0,w:56*s,h:58*s},2))cost+=110;
    for(let k=0;k<route.length;k+=Math.max(1,Math.round(route.length/16))){
      if(inside(r,route[k][0],route[k][1],4*s))cost+=4;
    }
    return {...r,target,cost};
  });
}
export function placeTags(view,route,s){
  const {w,h}=view;
  const a=route[0],b=route.at(-1),box=[94*s,61*s];
  const visible=([x,y])=>x>=0&&x<=w&&y>=0&&y<=h;
  const first=visible(a)?options(a,b,w,h,s,box,route):[null];
  const second=visible(b)?options(b,a,w,h,s,box,route):[null];
  let score=Infinity,best;
  for(const l of first)for(const r of second){
    const sum=(l?.cost||0)+(r?.cost||0)+(l&&r&&stack(l,r,7)?800:0);
    if(sum<score){score=sum;best=[l,r]}
  }
  return best;
}
function tag(d,r,s,station,info,i){
  if(!r)return;
  const {c,round,ellipse}=d,col=pins[i];
  const n=station[info.day][info.hour]?.[info.metric];
  d.at(r.x,r.y,s,0,()=>{
    c.shadowColor="#03152891";c.shadowBlur=8;c.shadowOffsetY=3;
    round(0,0,94,61,10,"#071a30f7",col,1.35);c.shadowColor="transparent";
    ellipse(17,17,9,9,col);
    c.font=font(840,11.7);c.textAlign="center";c.fillStyle=ink;c.fillText(i?"B":"A",17,21);
    c.font=font(720,15);c.textAlign="left";c.fillStyle="#f1faff";c.fillText(station.name,32,22,55);
    c.fillStyle=col;c.font=font(820,n==null?15:21);c.textAlign="center";
    c.fillText(n==null?"관측 없음":display(n,"°C"),47,49,82);
  });
}
export function trace(mesh,land,view){
  const count=Math.ceil(2*land.half*land.nx/100);
  const line=[];
  for(let i=0;i<=count;i++)line.push(view.screen(...onPath(mesh,land,i/count)));
  return line;
}
export function print(canvas,mesh,land,view,info){
  const {w,h}=view,{progress,clock,pixel}=info;
  const iw=Math.round(w*pixel),ih=Math.round(h*pixel);
  if(canvas.width!==iw||canvas.height!==ih){canvas.width=iw;canvas.height=ih}
  const c=canvas.getContext("2d"),d=draw(c);
  c.setTransform(iw/w,0,0,ih/h,0,0);
  c.clearRect(0,0,w,h);
  const {line,ellipse}=d;
  const s=cap(w/538,.825,1.17);
  c.lineJoin=c.lineCap="round";
  const route=trace(mesh,land,view);
  const tags=placeTags(view,route,s);
  const points=route.flatMap(([x,y])=>[x,y]);
  const [x,y]=view.screen(...onPath(mesh,land,progress)),k=Math.floor(progress*(route.length-1));
  line("#05172ce6",6.3*s,...points);
  line("#f6feff",2.9*s,...points);
  line(pins[0],3.2*s,...points.slice(0,(k+1)*2),x,y);
  c.setLineDash([1.9*s,8.1*s]);c.lineDashOffset=-clock*13;
  line("#37331cb8",1.6*s,...points);c.setLineDash([]);
  if(progress>.02&&progress<.98){
    ellipse(x,y,11*s,11*s,"#fff6b43e",0,"#fff9",1.5*s);
    ellipse(x,y,6.5*s,6.5*s,ink,0,"white",1.7*s);
    ellipse(x,y,3.9*s,3.9*s,"#ff903d");
  }
  const dots=[route[0],route.at(-1)];
  const stations=[land.tr.left,land.tr.right];
  for(const [i,p] of dots.entries()){
    const r=tags[i];if(!r)continue;
    const [u,v]=p,col=pins[i];
    line("#042238",4*s,u,v,...r.target);line(col,1.95*s,u,v,...r.target);
    ellipse(u,v,13*s,8.5*s,col+"37",0,col,1.4*s);
    ellipse(u,v,7*s,7*s,ink,0,"#fff",1.6*s);ellipse(u,v,4*s,4*s,col);
  }
  compass(d,view.northUp(land.tr.north),s);
  for(const [i,r] of tags.entries())tag(d,r,s,stations[i],info,i);
  return {tags,route};
}
