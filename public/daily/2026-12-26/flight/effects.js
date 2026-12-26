import {limit,random,draw,TAU} from "../paint.js";
import {position} from "./course.js";
import {screen,span,craftSize} from "./view.js";
import {aimForNext} from "./simulation.js?v=5";

function guide(d,v,r,motion,u){
  const {c}=d,g=r.course.rings[r.next];
  if(!g)return;
  const aim=aimForNext(r),z=g.at-r.distance,plane=screen(v,r.x,r.y);
  const ahead=screen(v,...position(g,r.time),z),where=screen(v,aim.x,aim.y);
  const tolerance=span(v,g.rx,g.ry),near=limit(1-z/30);
  const a=(plane.x-where.x)/tolerance.rx,b=(plane.y-where.y)/tolerance.ry;
  const ok=Math.hypot(a,b)<=(r.practice?1.35:1.055);
  const rim=g.heat?"#492710":"#082e53",color=g.heat?"#ffe14b":"#8dfff7";
  // Connect the physical hoop to its intercept on the player's control plane.
  const length=Math.hypot(ahead.x-where.x,ahead.y-where.y);
  if(length>u*20){
    c.save();c.globalAlpha=.85;
    c.setLineDash([5*u,7*u]);c.lineDashOffset=motion?r.time*18:0;
    d.line(rim,3.6*u,ahead.x,ahead.y,where.x,where.y);
    d.line(color,1.8*u,ahead.x,ahead.y,where.x,where.y);
    c.restore();
  }
  c.save();c.translate(where.x,where.y);
  const contracted=ok?.82:1;
  const n=u*(14+(motion?Math.sin(r.time*5)*1.03:0))*contracted;
  c.globalAlpha=limit((ok?.86:1)-near*.24);
  for(const [w,tint] of [[4.9,rim],[2.45,ok?"#faffff":color]]){
    for(let i=0;i<4;i++){
      const angle=i*TAU/4;
      c.beginPath();c.arc(0,0,n,angle+.36,angle+1.21);
      c.lineWidth=w*u;c.strokeStyle=tint;c.stroke();
      d.line(tint,w*u,Math.cos(angle)*n*.65,Math.sin(angle)*n*.65,Math.cos(angle)*n*1.31,Math.sin(angle)*n*1.31);
    }
  }
  if(!ok)d.ellipse(0,0,2.68*u,2.68*u,color,0,rim,1.5*u);
  c.restore();
  // The tips follow the plane and point toward a target outside the hit area.
  if(!ok){
    const angle=Math.atan2(where.y-plane.y,where.x-plane.x);
    const dx=Math.cos(angle),dy=Math.sin(angle),px=plane.x+dx*u*31,py=plane.y+dy*u*31;
    if(Math.hypot(where.x-plane.x,where.y-plane.y)>56*u){
      d.at(px,py,u,angle,()=>{
        d.line("#072e54",7,-4,-6,1,0,-4,6);
        d.line(color,3.6,-4,-6,1,0,-4,6);
      });
    }
  }
}
function warning(d,v,r){
  for(let i=r.threat;i<r.course.hazards.length;i++){
    const hazard=r.course.hazards[i],z=hazard.at-r.distance;
    if(z>54)break;
    const p=screen(v,...position(hazard,r.time),z);
    const {rx,ry}=span(v,hazard.rx,hazard.ry,z),s=Math.max(3.8,Math.min(rx,ry)*.4);
    d.line("#fff8ec",Math.max(2.2,s*.39),p.x-s,p.y-s,p.x+s,p.y+s);
    d.line("#fff8ec",Math.max(2.2,s*.39),p.x+s,p.y-s,p.x-s,p.y+s);
  }
}
function trails(d,v,r,p,history,paint){
  const width=craftSize(v)*v.width/(2*v.hw),count=history.length;
  for(const side of [-1,1]){
    const pigment=r.boost?"#96fff8":paint.trail;
    const tip=(x,y,bank)=>{
      const l=width*4.78*side;
      return [x+l*Math.cos(bank),y-l*Math.sin(bank)+width*.32];
    };
    let [x,y]=tip(p.x,p.y,r.bank);
    for(let i=count-1;i>=0;i--){
      const sample=history[i];
      const age=r.elapsed-sample.t;
      const prev=screen(v,sample.x,sample.y,-age*5.86);
      const [xx,yy]=tip(prev.x,prev.y,sample.bank);
      const alpha=limit(1-age*2.6);
      d.c.globalAlpha=alpha*(r.boost?.91:.51);
      d.line(pigment,Math.max(.6,width*(r.boost?.45:.22)*alpha),x,y,xx,yy);
      x=xx;y=yy;
    }
    d.c.globalAlpha=1;
    const [x1,y1]=tip(p.x,p.y,r.bank);
    d.glow(x1,y1,width*.57,pigment+"c3");
  }
}
function impact(d,v,p,r,u,item,motion){
  const {c}=d;
  const t=limit((r.elapsed-item.start)/.86);
  const {event:e}=item;
  const passed=e.type==="gate",damage=e.type==="hit",deflect=e.type==="shield";
  const tint=passed?(e.heat?"#ffe96b":e.centered?"#a5fff8":"#ffffff"):damage?"#ff9a8a":deflect?"#9afffd":"#ffffff";
  const label=passed?((e.centered?"정중앙 ":"")+"+"+e.value):damage?"충돌  −"+(r.practice?6:16):deflect?"방어":"놓침";
  const origin=screen(v,e.x,e.y);
  if(motion&&(passed||deflect||damage)){
    c.globalAlpha=1-limit(t*1.52);
    for(let j=0;j<22;j++){
      const theta=j*TAU/22,L=(22+t*108)*(1+Math.cos(j*291)*.32)*u;
      const x=origin.x+Math.cos(theta)*L,y=origin.y+Math.sin(theta)*L+t*t*21;
      d.at(x,y,u*(1-t),theta+t*6,()=>d.box(-3.3,-1.8,7,3.6,j%3?tint:"#ffffff"));
    }
  }
  c.save();
  c.globalAlpha=limit((1-t)*3.55);
  const left=limit(p.x,74*u,v.width-74*u),y=Math.max(82,p.y-u*(47+(motion?t*37:0)));
  c.font="800 "+Math.round(19*u)+"px Frost, sans-serif";c.textAlign="center";
  c.strokeStyle="#0a2245";c.fillStyle=tint;c.lineWidth=4.6*u;
  c.strokeText(label,left,y);c.fillText(label,left,y);
  c.restore();c.globalAlpha=1;
}
export function overlays(canvas){
  const c=canvas.getContext("2d"),d=draw(c);
  const visible=[],history=[];
  const randomValue=random(905);
  const streaks=Array.from({length:74},()=>({w:randomValue()*TAU,f:randomValue(),rate:.21+randomValue()*.32}));
  function reset(){visible.length=0;history.length=0}
  function add(r,event){
    if(["miss","gate","hit","shield"].includes(event.type))visible.push({event,start:r.elapsed});
  }
  function drawFrame(v,r,paint,pixel,motion){
    const {width:w,height:h}=v;
    const width=Math.round(w*pixel),height=Math.round(h*pixel);
    if(canvas.width!==width||canvas.height!==height){
      canvas.width=width;canvas.height=height;
      c.setTransform(width/w,0,0,height/h,0,0);c.lineJoin="round";c.lineCap="round";
    }
    c.clearRect(0,0,w,h);
    if(!r)return;
    const u=limit(Math.min(w/820,h/560),.77,1.34);
    const p=screen(v,r.x,r.y);
    const warningTint=r.freeze>.46?"#ff4762":r.boost?"#6dfffa":r.energy<24?"#3bb3ff":"";
    if(warningTint){
      c.save();c.scale(w,h);
      const grad=c.createRadialGradient(.5,.48,.27,.5,.48,.72);
      grad.addColorStop(0,warningTint+"00");grad.addColorStop(1,warningTint+(r.freeze>.46?"9f":"8c"));
      d.box(0,0,1,1,grad);c.restore();
    }
    if(motion){
      for(let i=0;i<(r.boost?74:38);i++){
        const s=streaks[i],f=(r.time*s.rate+s.f)%1;
        const x=Math.cos(s.w)*w*.698,y=Math.sin(s.w)*h*.823;
        const k=(r.boost?.094:.023)*f*f;
        const dx=r.wind*.321*w*f*f,px=w*.5+x*f+dx,py=h*.348+y*f;
        c.globalAlpha=limit((f-.35)*1.23,0,.59);
        d.line(r.boost?"#c1fff4":"#ffffff",u*(.57+f),px,py,px-(x+dx)*k,py-y*k);
      }
      c.globalAlpha=1;
      if(!history.length||r.elapsed-history.at(-1).t>=.025)history.push({x:r.x,y:r.y,bank:r.bank,t:r.elapsed});
      while(r.elapsed-history[0].t>.39)history.shift();
      trails(d,v,r,p,history,paint);
    }
    if(r.guard){
      const rad=craftSize(v)*w/(v.hw*2)*5.52;
      d.ellipse(p.x,p.y,rad,rad*.65,"#43ffef13",-r.bank,"#a6fff9b0",2*u);
    }
    warning(d,v,r);guide(d,v,r,motion,u);
    while(visible.length&&r.elapsed-visible[0].start>.86)visible.shift();
    for(const message of visible)impact(d,v,p,r,u,message,motion);
  }
  function review(r,events){
    visible.length=0;
    if(history.length&&Math.abs(history.at(-1).t-r.elapsed)>.11||history.at(-1)?.t>r.elapsed)history.length=0;
    for(const event of events)visible.push({event,start:event.elapsed});
  }
  function split({width:w,height:h,panes},pixel,motion){
    const width=Math.round(w*pixel),height=Math.round(h*pixel);
    if(canvas.width!==width||canvas.height!==height){
      canvas.width=width;canvas.height=height;
    }
    c.setTransform(width/w,0,0,height/h,0,0);c.lineJoin="round";c.lineCap="round";
    c.clearRect(0,0,w,h);
    for(const {x,y,view:v,frame:r} of panes){
      c.save();c.translate(x,y);c.beginPath();c.rect(0,0,v.width,v.height);c.clip();
      warning(d,v,r);
      guide(d,v,r,motion,limit(Math.min(v.width/710,v.height/470),.49,1.18));
      c.restore();
    }
  }
  return {frame:drawFrame,split,reset,add,review};
}
