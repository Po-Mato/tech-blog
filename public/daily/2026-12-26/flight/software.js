// A depth-sorted Canvas 2D path for devices without WebGL2. It shares gate
// positions, camera, hit boxes, input and timing with the GPU renderer.
import {draw,limit,random,TAU,mix} from "../paint.js";
import {skyLayer,colorsFor,cities} from "./sky.js";
import {profile} from "./profiles.js";
import {hero,screen,span,project,craftSize} from "./view.js";
import {position} from "./course.js";
import {previousPoint} from "./simulation.js?v=5";

function prop(d,paint,x,y,t,s=1){
  d.at(x,y,s,0,()=>{
    const {body,accent,stripe}=paint;
    d.round(-18,-13,36,44,16,accent);
    d.round(-18,-16,36,35,14,body);
    d.ellipse(0,0,16,16,stripe);
    d.ellipse(0,0,12,12,accent);
    d.ellipse(0,0,29,31,"#bbdeec21");
    for(let i=0;i<3;i++){
      d.at(0,0,1,t*28+TAU*i/3,()=>{
        d.round(-2.4,-32,4.8,31,2.4,"#152744");
        d.round(-2.4,-32,4.8,6,2.3,stripe);
      });
    }
    d.ellipse(0,0,6,6,body);
    d.ellipse(-1,-1,4,4,stripe);
  });
}
export function badge(d,paint,t=0){
  if(paint.frame){d.at(0,0,1.87,0,()=>profile(d,paint,t,true));return}
  const {shape,ellipse,round,line,c}=d;
  const {body,accent,stripe,glass}=paint;
  const off=mix(accent,body,.42),shade=mix(body,"#301631",.4);
  // Rear stabilizers and far wing.
  shape(accent,43,-13,74,-73,97,-83,97,-4,52,6);
  shape(body,47,-12,77,-72,92,-78,92,-4);
  shape(stripe,65,-48,94,-58,94,-48,60,-39);
  shape(shade,40,-24,139,-26,135,-15,46,-7);
  shape(stripe,71,-25,138,-27,135,-19,68,-17);
  shape(shade,-28,2,-196,-44,-203,-64,-193,-57,-8,-35);
  shape(body,-13,-18,-193,-51,-186,-66,-9,-42);
  shape(stripe,-147,-59,-128,-57,-139,-39,-156,-42);
  shape("#fffbdc",-121,-56,-113,-55,-122,-36,-131,-38);
  prop(d,paint,-127,-29,t,.97);
  // Hull and cockpit.
  d.path([-95,2,[-88,-44,-46,-51,12,-38],90,-25,[115,-18,100,-3,71,4],[34,20,-12,51,-61,46],[-87,44,-95,18,-95,2]],body,null,1,true);
  shape(shade,-84,28,[-49,22,20,5],94,-12,[90,4,13,21],[-50,60,-81,39]);
  d.path([-47,-34,[-38,-91,8,-94,27,-33],[-9,-15,-47,-34]],accent,null,1,true);
  d.path([-43,-38,[-34,-85,3,-87,22,-37],[-8,-20,-43,-38]],glass,null,1,true);
  line("#c9fbff",3,-34,-44,[-26,-62,-11,-66]);
  line(accent,4,-8,-74,[6,-59,8,-30]);
  shape(stripe,-84,18,-1,2,83,-15,86,-10,11,10,-79,26);
  ellipse(-74,12,31,35,stripe,.24);
  ellipse(-80,13,25,31,accent,.2);
  ellipse(-88,15,15,20,"#0b2540",.16);
  ellipse(-92,11,8,9,glass);
  ellipse(-94,9,2,3,"#f9ffff");
  // Near wing, stripes and the observation number.
  shape(off,-32,5,4,-18,202,21,190,48,94,43);
  shape(body,-33,0,8,-24,200,15,188,40,104,36);
  shape(stripe,109,-4,132,1,121,37,99,35);
  shape("#fffee3",138,2,148,4,139,38,128,37);
  shape(accent,183,37,201,9,218,-6,202,34);
  ellipse(214,-4,4,4,"#ff5744");
  c.save();c.transform(1,.2,-.51,.58,75,17);
  c.fillStyle=accent;c.font="900 31px Frost, sans-serif";c.fillText("26",-7,0);c.restore();
  round(4,5,52,23,11,shade);
  prop(d,paint,31,19,t,1.18);
}
export function back(d,p,x,y,s,roll,t){
  d.at(x,y,s,-roll,()=>{
    if(p.frame){profile(d,p,t);return}
    const {body,accent,stripe,glass}=p;
    for(const side of [-1,1]){
      d.c.save();d.c.scale(side,1);
      d.shape(accent,0,-5,92,0,105,-12,101,5,23,12,0,9);
      d.shape(body,0,-10,94,-3,104,-14,100,1,20,8,0,5);
      d.shape(stripe,68,-4,77,-4,75,4,66,5);
      d.ellipse(99,-8,2.5,3,stripe);
      d.line(accent,3.8,6,11,31,22);
      d.ellipse(32,22,3.8,6,"#142a4d");
      prop(d,p,37,2,t,.58);
      d.c.restore();
    }
    d.ellipse(0,-9,15,16,accent);
    d.ellipse(0,-9,11,12,glass);
    d.ellipse(0,3,17,15,body);
    d.ellipse(0,7,12,11,accent);
    d.round(-36,3,72,7,2,stripe);
    d.round(-4,-23,8,34,4,body);
    d.ellipse(0,6,4,4,"#ffffff");
  });
}
function city(d,p,x,y,f,index,side){
  const height=(12+Math.sin(index*132)*5)*f;
  const w=f*5.7,shade=mix(p.mid,p.near,.65);
  d.box(x-w*.5,y-height,w,height,shade);
  d.box(x-w*.5,y-height,w,.28*f,p.snow);
  d.box(x-w*.5+(side<0?w*.7:0),y-height,w*.28,height,p.near);
  for(let j=1;j<height/f;j+=1.2){
    d.box(x-w*.42,y-height+f*j,w*.85,f*.53,p.haze+"45");
    if(Math.cos(j+index)<-.31)d.box(x-w*.37,y-height+f*j,w*.17,f*.53,p.night?"#ffe98d":"#cbf1ff");
  }
}
function evergreen(d,p,x,y,s){
  d.box(x-.17*s,y-1.6*s,.34*s,1.6*s,p.near);
  for(let i=0;i<3;i++){
    const w=(1-i*.179)*s,top=y-s*(3.6+i);
    d.shape(p.wood,x-w,top+3*s,x,top,x+w,top+3*s);
    d.shape(p.snow,x-w*.87,top+2.64*s,x,top,x+w*.67,top+2*s,x+w*.36,top+1.81*s,x-w*.12,top+2.2*s,x-w*.22,top+1.92*s);
  }
}
function tower(d,p,x,y,s,t,light){
  const h=12*s,w=1.1*s;
  d.shape("#d8eaff",x-w,y,x+w,y,x+w*.57,y-h,x-w*.57,y-h);
  if(light){
    d.box(x-w*.85,y-h*.66,w*1.7,h*.18,"#e8573d");
    d.round(x-w*1.54,y-h-2*w,3*w,2*w,w*.33,p.near);
    d.box(x-w,y-h-w*1.7,2*w,w,"#ffdd67");
    d.shape("#e5484d",x-w*1.9,y-h-2*w,x,y-h-3.5*w,x+w*1.9,y-h-2*w);
  }else{
    for(let i=0;i<3;i++)d.at(x,y-h,s,t*1.6+i*TAU/3,()=>d.shape(p.snow,-.24,.02,-.6,-3,0,-6.5,.13,0));
    d.ellipse(x,y-h,w*.5,w*.5,p.near);
  }
}
function landscape(d,v,p,course,distance,t){
  const w=v.width,h=v.height,sky=v.horizon*h;
  const ground=-v.hh*1.28,edge=(p.ocean?1.7:1.08)*v.ux+3.1;
  const pt=(x,z,y=ground)=>project(v,x,y,z);
  const river=cities.has(course.zone)||p.ocean;
  const surface=river?p.water:p.snow;
  d.box(0,sky+1,w,h-sky,d.linear(0,sky,0,h,p.fog,surface,mix(surface,p.near,.18)));
  const density=9,first=Math.floor(distance/density);
  for(let k=first+21;k>=first-1;k--){
    const z=k*density-distance;
    const r=random(course.seed+Math.abs(k)*683);
    const center=pt(0,z),scale=project(v,2,0,z).x-center.x;
    if(z<-10||center.y>=h*3.6)continue;
    const a=pt(-edge,z),b=pt(edge,z),left=pt(-edge,z+density),right=pt(edge,z+density);
    const low=river?p.soil:p.snow;
    d.c.globalAlpha=limit((185-z)/118);
    d.shape(low,0,a.y+1,a.x,a.y+1,left.x,left.y-1,0,left.y-1);
    d.shape(low,w,b.y+1,b.x,b.y+1,right.x,right.y-1,w,right.y-1);
    if(center.y<h){
      const len=(.94+2.48*r())*scale;
      for(let i=0;i<4;i++){
        const mark=pt((r()-.5)*edge*1.52,z+density*r());
        d.line(river?"#e2ffff9e":"#ffffff75",Math.max(.62,scale*.063),mark.x,mark.y,mark.x+len,mark.y);
      }
    }
    for(const side of [-1,1]){
      const bottom=pt(side*(edge+1.3+r()*2.4),z);
      const x=bottom.x,y=bottom.y;
      if(x<-scale*9||x>w+scale*9)continue;
      if(cities.has(course.zone))city(d,p,x,y,scale*.62,k,side);
      else if(k%6===1&&(p.ocean||course.zone==="turbines"))tower(d,p,x,y,scale*.7,t,p.ocean);
      else if(!p.ocean||r()>.42){
        const height=scale*(1.3+r()*3.5);
        d.shape(p.soil,x-height*2.3,y,x-height*.84,y-height*.76,x+height*.62,y-height,x+height*2.8,y);
        d.shape(p.snow,x-height*1.9,y-height*.18,x-height*.84,y-height*.76,x+height*.62,y-height,x+height*1.35,y-height*.42,x-height*.18,y-height*.42);
        evergreen(d,p,x-side*height*.59,y,scale*(.46+r()*.51));
      }
    }
    d.c.globalAlpha=1;
  }
}
function marker(d,v,r,g,storm){
  const z=g.at-r.distance,[x,y]=position(g,r.time),p=screen(v,x,y,z);
  const {rx,ry}=span(v,g.rx,g.ry,z);
  const w=Math.min(rx,ry),rim=g.heat?"#8a370a":"#0a325d",color=g.heat?"#ff890f":"#079bda";
  const light=g.heat?"#fff287":"#81fffa";
  if(storm){
    d.ellipse(p.x,p.y,rx,ry,"#3b2464",0,"#f54768",.18*w);
    for(let i=0;i<10;i++){
      const a=TAU*i/10+r.time*1.32;
      d.at(p.x+Math.cos(a)*rx,p.y+Math.sin(a)*ry,w,a,()=>d.shape("#ff5a6c",-.27,-.17,.36,0,-.27,.17));
    }
    return;
  }
  const ring=(s,t,stroke)=>d.ellipse(p.x,p.y,rx*s,ry*s,"#00000000",0,t,Math.max(1.5,w*stroke));
  ring(1.03,rim,.28);ring(1.02,color,.18);ring(1,light,.084);
  for(let i=0;i<4;i++){
    const a=i*TAU*.25+g.phase+r.time*.51;
    d.at(p.x+rx*Math.cos(a),p.y+ry*Math.sin(a),Math.max(7,w),a,()=>{
      d.round(-.13,-.14,.31,.28,.036,rim);
      d.box(-.062,-.1,.115,.19,"#ffffff");
    });
  }
}
export function software(canvas){
  const c=canvas.getContext("2d",{alpha:false}),d=draw(c);
  let course,paint,p,sky,signature;
  function load(current,colors){
    if(course!==current){course=current;p=colorsFor(course);signature=""}
    paint=colors;
  }
  function resize(v,pixel,w=v.width,h=v.height){
    const key=[w,h,v.width,v.height,v.horizon,pixel].join("/");
    if(key!==signature){
      sky=skyLayer(course,v);signature=key;
      canvas.width=Math.round(w*pixel);canvas.height=Math.round(h*pixel);
      c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      c.lineJoin="round";c.lineCap="round";
    }
  }
  function frame(v,r,t,trace,pixel){
    resize(v,pixel);
    paintScene(v,r,t,trace);
  }
  function split({width,height,panes},pixel){
    resize(panes[0].view,pixel,width,height);
    c.fillStyle="#071b34";c.fillRect(0,0,width,height);
    for(const {x,y,view:v,frame:r} of panes){
      c.save();c.translate(x,y);
      c.beginPath();c.rect(0,0,v.width,v.height);c.clip();
      paintScene(v,r,r.time,null);
      c.restore();
    }
  }
  function paintScene(v,r,t,trace){
    const {width:w,height:h}=v;
    c.drawImage(sky,0,0,w,h);
    landscape(d,v,p,course,r?.distance||0,t);
    if(!r){
      const pose=hero(v,t),a=project(v,pose.x,pose.y,0);
      d.at(a.x,a.y,pose.size*w/(v.hw*2)*.026,-pose.roll,()=>badge(d,paint,t));
      return;
    }
    for(let i=Math.min(r.course.rings.length-1,r.next+5);i>=r.next;i--){
      const gate=r.course.rings[i];
      if(gate.at-r.distance>129)continue;
      marker(d,v,r,gate,false);
      for(let j=r.threat;j<r.course.hazards.length&&r.course.hazards[j].at<=gate.at;j++){
        if(r.course.hazards[j].at===gate.at)marker(d,v,r,r.course.hazards[j],true);
      }
    }
    const scale=craftSize(v)*w/(2*v.hw)*.052;
    const ghost=previousPoint(trace,r.distance);
    if(ghost&&Math.hypot(ghost.x-r.x,ghost.y-r.y)>.153){
      const a=screen(v,ghost.x,ghost.y);
      c.globalAlpha=.36;back(d,paint,a.x,a.y,scale,0,t);c.globalAlpha=1;
    }
    const a=screen(v,r.x,r.y);
    if(r.freeze<.36||Math.floor(t*14)%4!==1)back(d,paint,a.x,a.y,scale,r.bank,t);
  }
  function dispose(){sky=null}
  return {load,frame,split,dispose,kind:"canvas"};
}
