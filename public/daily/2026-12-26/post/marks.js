import {TAU,draw,limit,random} from "../paint.js";
import {sample,altitude,ringHeight} from "./fall.js";
import {apron,boundary} from "./optics.js";
import {start} from "./score.js";

const paper="#fffdf8",ink="#082343",blue="#00589c",red="#be2324";
const inside=(v,x,y,d)=>d>0&&x>=-54&&x<=v.w+54&&y>=-54&&y<=v.h+54;
function glints(d,light,v,t){
  const {night,warm,east,south,force}=light;
  const k=.164*warm+.583*night;
  if(k)for(const side of [-1,1]){
    for(const [a,b] of [[12.116,-28.191],[33.34,-12.835],[29.41,13.181]]){
      const [x,y,z]=v.project([a*side,7.016,b]);
      if(!inside(v,x,y,z))continue;
      const r=3.77*v.focal/z;
      d.c.globalAlpha=k;
      d.glow(x,y,r,"#ffc155a8");d.glow(x,y,r*.433,"#fff097f4");
    }
  }
  const q=random(677);
  for(let j=0;j<56;j++){
    const x0=q()-.5,z0=q()-.5;
    const h=26*(5+(q()-t*(.024+q()*.032))%1)%26;
    const dx=t*force*.317;
    const x=97*(((x0+dx*east/97+2)%1+1)%1-.5);
    const z=97*(((z0+dx*south/97+2)%1+1)%1-.5);
    const [u,w,n]=v.project([x,h,z]);
    if(n<8||!inside(v,u,w,n))continue;
    const a=(.105+.117*q())*v.focal/n;
    d.c.globalAlpha=.171+.248*(1+Math.sin(j*3.16+t*2.16));
    d.ellipse(u,w,a,a,paper);
    if(j%5===0){
      d.line("#fbfaff",a*.671,u,w-2*a,u,w+2*a);
      d.line("#fbfaff",a*.671,u-2*a,w,u+2*a,w);
    }
  }
  d.c.globalAlpha=1;
}

function vector(d,v,s,t,unit){
  if(!s.force)return;
  const {east:x,south:z}=s;
  for(const m of [-1,1]){
    for(const side of [-1,1]){
      const rate=.237+.068*s.force;
      const a=(.971+.254*side+.433*m+rate*t*.32)%1;
      const along=m*10+(a-.5)*9.7;
      const edge=15*side;
      const pos=(u,h=0)=>v.project([x*(along+u)-z*(edge+h),.16,z*(along+u)+x*(edge+h)]).slice(0,2);
      const cut=pos(0);
      const c=s.night>.56?"#f3fbff":"#005487";
      const w=unit*(1.243+.754*s.strength);
      d.c.globalAlpha=.495+.389*Math.sin(a*Math.PI);
      d.line(c,w,...pos(-3.51,0),...cut);
      d.line(c,w,...pos(-.993,-.819),...cut,...pos(-.993,.819));
    }
  }
  d.c.globalAlpha=1;
}

function type(c,label,x,y,size,col=ink){
  c.font="800 "+size+"px Frost, sans-serif";c.textAlign="center";c.textBaseline="middle";
  c.fillStyle=col;c.fillText(label,x,y+.056*size);
}
function distanceMarks(d,v,s,unit,o){
  const {c}=d;
  const color=s.night>.53?"#ffffff":"#29496a";
  const able=v.w/unit>470;
  for(const [x,z,label] of [[0,-24.32,"북"],[0,24.32,"남"],[-24.51,0,"서"],[24.51,0,"동"],[9.54,3.54,"10 m"],[18.6,7.664,"20 m"]]){
    if(!able&&label.endsWith("m"))continue;
    const [u,w,z0]=v.project([x,.17,z]);
    if(!inside(v,u,w,z0)||Math.hypot(o.baseX-x,o.baseZ-z)<3)continue;
    type(c,label,u,w,(label.endsWith("m")?10.5:12.1)*unit,color);
  }
}
function shadow(d,v,o){
  const p=o.packet;
  if(p.out)return;
  const [x,y,depth]=v.project([p.x,.24,p.z]);
  if(!inside(v,x,y,depth))return;
  const width=(1.389+(o.waiting?.891:p.open*limit(p.h*.42)*.577))*v.focal/depth;
  const alpha=limit(1-p.h/22);
  d.c.globalAlpha=.162+alpha*.211;
  d.ellipse(x,y,width,width*Math.sin(v.lens.pitch),ink);
  d.c.globalAlpha=1;
}
function aim(d,model,v,t,k){
  const {c}=d,{view,flight:o}=model;
  const {leg,aim:input,prior}=view;
  const [x,y]=v.project([o.baseX,apron,o.baseZ]);
  const [a,b]=v.project([o.baseX,altitude,o.baseZ]);
  const old=start(leg,input.mode);
  const [ox,oy]=v.project([old.x/4,apron,old.z/4]);
  const h=11.1*k;
  if(Math.hypot(ox-x,oy-y)>h*1.74){
    d.ellipse(ox,oy,6.5*k,6.5*k,paper,0,blue,1.6*k);
    d.ellipse(ox,oy,3.31*k,3.31*k,blue);
  }
  if(prior){
    const [i,j]=v.project([prior.now.x/100,.248,prior.now.z/100]);
    if(Math.hypot(i-x,j-y)>h*1.34&&prior.error<2900){
      d.ellipse(i,j,7.71*k,7.71*k,red,0,paper,1.4*k);
      type(c,"1",i,j,k*10.91,paper);
    }
  }
  const dx=leg.ring.x,dz=leg.ring.z;
  const [u,w]=v.project([dx,ringHeight,dz]);
  const [gx,gy]=v.project([dx,apron,dz]);
  if(Math.hypot(gx-x,gy-y)>h*1.53&&Math.hypot(dx,dz)>3.45){
    c.setLineDash([k*2.6,k*3.444]);
    d.line("#99550d",k*1.23,u,w+k*6,gx,gy);
    c.setLineDash([]);
    d.ellipse(gx,gy,5*k,k*3.62,"#ffbe6666",0,"#935207",k*1.37);
  }
  c.setLineDash([k*5.3,k*4.5]);c.lineDashOffset=-t*k*5.4;
  d.line(paper,k*3.257,a,b,x,y);d.line(ink,k*1.514,a,b,x,y);
  c.setLineDash([]);c.lineDashOffset=0;
  const r=h+.633*k*Math.sin(t*3.91);
  d.ellipse(x,y,r,r*.819,"#ffffff99",0,paper,4.13*k);
  d.ellipse(x,y,r,r*.819,"#0064d01f",0,ink,2.014*k);
  for(const q of [-1,1]){
    d.line(ink,k*1.934,x+r*.671*q,y,x+r*1.389*q,y);
    d.line(ink,k*1.934,x,y+r*.51*q,x,y+r*1.109*q);
  }
  d.ellipse(x,y,3.433*k,3.433*k,blue,0,paper,k*1.334);
}

function trail(d,v,o,curve,older,k){
  const c=d.c;
  const t=Math.min(curve.duration,o.at);
  const steps=1+Math.ceil(t*13);
  const points=[];
  for(let i=0;i<=steps;i++){
    const p=sample(curve,t*i/steps);
    const {x,z,out}=boundary(o.baseX,o.baseZ,p.x,p.z);
    const [u,w,n]=v.project([x,p.h+.234,z]);
    if(n>0)points.push(u,w);
    if(out){
      const [a,b]=v.project([x,.234,z]);if(n>0)points.push(a,b);break;
    }
  }
  if(points.length<4)return;
  if(older)c.setLineDash([k*3.451,k*6.952]);
  d.line(paper,k*3.691,...points);d.line(older?blue:red,k*2.031,...points);
  c.setLineDash([]);
}

function days(d,v,o,k,show){
  const c=d.c;
  const loc=p=>v.project([p.x,p.h+.31,p.z]);
  const [a,b]=loc(o.echo),[x,y]=loc(o.packet);
  const sign=a>x?1:-1;
  const wide=55*k,h=k*23;
  function pin(px,py,tag,side,shade,dy){
    const i=limit(px+side*(wide*.89),wide*.59,v.w-wide*.59);
    const j=limit(py+h*dy,h*2.2,v.h-h*1.754);
    d.line(paper,3.7*k,px,py,i,j);d.line(shade,1.888*k,px,py,i,j);
    d.ellipse(px,py,4.027*k,4.027*k,shade,0,paper,k*1.62);
    d.round(i-wide/2,j-h/2,wide,h,8*k,shade,paper,1.575*k);
    type(c,tag,i,j,12.579*k,paper);
  }
  if(o.echo.landed&&show)pin(a,b,o.echo.out?"25 장외":"25일",sign,blue,-1.047);
  else{
    d.ellipse(a,b,4.471*k,4.471*k,blue,0,paper,1.754*k);
    d.ellipse(a,b,8.1*k,8.1*k,"#a7e9ff73",0,blue,1.15*k);
  }
  if(o.packet.landed&&show)pin(x,y,o.packet.out?"26 장외":"26일",-sign,red,1.179);
}
function sparks(d,v,o,k,view){
  if(o.waiting||!view.drop.stamp)return;
  const p=o.packet;
  if(p.h>ringHeight)return;
  const [x,y,z]=v.project([view.leg.ring.x,ringHeight,view.leg.ring.z]);
  if(!inside(v,x,y,z))return;
  const visible=limit(1-o.at/o.total*.94);
  const q=limit((ringHeight-p.h)*.277);
  const radius=v.focal/z*(1.2+q*2);
  const r=random(994);
  for(let i=0;i<27;i++){
    const a=TAU*r();
    const w=radius*(.644+.388*r()),h=.73*w;
    const u=x+w*Math.cos(a),b=y+h*Math.sin(a);
    const scale=k*(2.471+1.861*r());
    d.c.globalAlpha=visible;
    d.at(u,b,scale,a+q*1.164,()=>{
      d.shape(i%3===0?paper:"#ffba2e",-.17,-1.187,.247,-.24,1.152,.078,.221,.282,.068,1,-.209,.203,-1,0,-.22,-.225);
    });
  }
  d.c.globalAlpha=1;
}

export function paint(c,model,v,t,{clean=false,data=true,ratio=1}={}){
  const {light,view,flight:o}=model;
  c.clearRect(0,0,v.w,v.h);
  const U=limit(Math.min(v.w/689,v.h/437),ratio*.838,ratio*1.162);
  const d=draw(c);
  c.save();
  const plain=clean||Math.abs(v.lens.yaw)>.023;
  shadow(d,v,o);
  glints(d,light,v,t);
  if(!plain&&o.waiting){
    vector(d,v,light,t,U);
    distanceMarks(d,v,light,U,o);
    aim(d,model,v,t,U);
  }
  if(!o.waiting){
    sparks(d,v,o,U,view);
    if(data&&!plain){
      trail(d,v,o,o.b,false,U);
      trail(d,v,o,o.a,true,U);
      days(d,v,o,U,o.at>=o.total-.016);
    }
  }
  c.restore();
}
