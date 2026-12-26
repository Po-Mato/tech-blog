// Simplified head-on and chase views for Canvas-only play and the tiny
// emblem in the tower log. The glider and propellers remain separate layers.
import {TAU,mix} from "../paint.js";
const snow="#fff8df",steel="#779cba",dark="#101f37",flare="#8afaf9";

function mirror(c,one){
  for(const side of [-1,1]){
    c.save();c.scale(side,1);one(side);c.restore();
  }
}
function rotor(d,p,x,y,r,n,t){
  d.at(x,y,r,0,()=>{
    d.ellipse(0,0,1,1,"#c3ecff25");
    for(let i=0;i<n;i++){
      d.at(0,0,1,t*28+TAU*i/n,()=>{
        d.shape(dark,-.048,-.082,-.105,-.58,-.093,-.937,.054,-.945,.103,-.444,.081,-.083);
        d.shape(p.stripe,-.093,-.817,-.065,-.987,.05,-.99,.055,-.833);
      });
    }
    d.ellipse(0,0,.201,.201,p.accent);
    d.ellipse(0,0,.166,.166,p.stripe);
    d.ellipse(-.01,-.026,.061,.061,snow);
  });
}
function wing(d,p,w,y,tip,arc,span=7){
  const {body,stripe,accent}=p;
  const end=y-tip;
  d.shape(accent,0,y-3,w-4,end-3,w,end-arc-2,w,end+3,w-4,end+5,0,y+span);
  d.shape(body,0,y-5,w-6,end-4,w,end-arc-2,w-3,end+1,0,y+1);
  const r=tip*.76;
  d.shape(stripe,w*.72,y-r-4,w*.82,y-r-4,w*.81,y-r+3,w*.727,y-r+2);
  d.line(snow,.97,0,y-4,w-5,end-3);
}
function nose(d,p,y,rx=16,ry=14){
  d.ellipse(0,y-9,rx-3,ry,p.accent);
  d.ellipse(0,y-10,rx-5,ry-1,d.linear(0,y-22,0,y-3,"#c5fbff",p.glass,p.accent));
  d.line(snow,1.47,-6,y-15,[-5,y-18,-3,y-18]);
  d.ellipse(0,y+2,rx,ry,p.accent);
  d.ellipse(0,y,rx,ry-2,p.stripe);
  d.ellipse(0,y-2,rx,ry-3,p.body);
}
function skis(d,p,t,front,s){
  const {line,round}=d;
  line(steel,2.2,15,5,21,29,8,5);
  line(dark,1.5,0,28,21,28);
  round(14,27,14,5,2,dark);round(15,25,12,5,2,p.body);
  line(dark,2.9,63,7,68,-27,72,7);
  line(steel,1.2,16,6,68,-27,65,7,22,-27);
  line(dark,2.4,10,-7,19,-28);
  wing(d,p,96,8,4,1);
  wing(d,p,104,-26,4,3);
  d.ellipse(103,-33,1.75,1.72,s<0?"#f96750":"#86ffca");
}
function floats(d,p,t,front,s){
  const {line,ellipse}=d;
  line(p.accent,2.3,71,-18,76,19,87,-19);
  line(steel,1.4,79,-19,76,14);
  line(p.accent,3,8,1,55,-18);
  ellipse(76,19,8,7,p.accent);
  ellipse(76,17,7,6,p.stripe);
  ellipse(76,15,6,4,p.body);
  wing(d,p,104,-18,5,7);
  ellipse(38,-19,8.8,9,p.accent);
  ellipse(38,-19,7.4,7.4,front?dark:p.body);
  if(front)rotor(d,p,38,-19,19,3,t*s);
  else{
    ellipse(38,-17,4,4,dark);
    ellipse(38,-17,2,2,p.stripe);
    ellipse(38,-19,19,18,"#def8ff1a");
  }
  ellipse(104,-30,1.6,2,s<0?"#f45558":"#71ffd5");
}
function dual(d,p,t,front,s){
  wing(d,p,104,2,8,13);
  d.line(p.accent,2.2,8,-2,15,-25,8,-22);
  d.ellipse(35,2,7,7,p.accent);
  d.ellipse(35,1,5,5,p.body);
  d.ellipse(35,0,3.6,3.6,p.stripe);
  d.ellipse(104,-21,1.9,1.8,s<0?"#ff5544":"#45ffba");
}
function turbine(d,p,t,front,s){
  const {shape,ellipse}=d;
  wing(d,p,78,1,4,0,6);
  shape(p.accent,20,6,53,-34,56,-34,33,3);
  shape(p.body,20,2,53,-34,51,-25,33,0);
  d.line(p.stripe,3,43,-21,47,-19);
  ellipse(78,-5,24,24,p.accent);
  ellipse(78,-5,22,22,p.body);
  ellipse(78,-5,20,20,flare);
  ellipse(78,-5,18,18,dark);
  rotor(d,p,78,-5,18,9,t*s*.695);
  d.line(p.stripe,3.2,98,-14,105,-24);
  ellipse(102,-5,2.6,2.1,s<0?"#ff7741":"#76ffe3");
}
export function profile(d,p,t,front=false){
  const {body,stripe,accent,frame}=p;
  const {ellipse,line,shape,round}=d;
  const rear=!front;
  const unit=[null,skis,floats,dual,turbine][frame];
  if(!unit)return;
  if(frame===1||frame===2){
    round(-4,-35,8,40,3,body);round(-4,-30,8,4,0,stripe);
  }
  mirror(d.c,s=>unit(d,p,t,front,s));
  if(frame===2){
    line(accent,13,0,-17,0,1);
    if(front)round(-36,-31,72,5,2,body);
    shape(accent,-18,-3,18,-3,14,15,0,25,-14,15);
    shape(stripe,-16,3,16,3,14,11,-14,11);
  }
  if(frame===4){
    mirror(d.c,()=>{
      wing(d,p,42,0,1,1,2);
      ellipse(19,1,7,7,accent);ellipse(19,1,5,5,rear?flare:stripe);
    });
  }
  nose(d,p,frame===1?0:1,frame===2?18:16);
  if(front){
    if(frame===1){
      ellipse(0,0,17,17,accent);ellipse(0,0,15,15,steel);ellipse(0,0,13,13,dark);
      rotor(d,p,0,0,30,4,t);
    }else if(frame===2)shape(accent,0,6,-6,9,0,23,6,9);
    else ellipse(0,4,frame===3?9:5,frame===3?8:3,accent);
  }else{
    if(frame<=2){
      const h=frame===2?-27:-4;
      if(frame===1)ellipse(0,0,30,30,"#b2e5ff17");
      round(-35,h-2,70,6,3,accent);round(-35,h-3,70,4,2,stripe);
      round(-4,-33,8,39,3,body);round(-4,-27,8,5,1,accent);ellipse(0,3,5,5,accent);
      ellipse(0,3,2,2,snow);
    }else if(frame===4)ellipse(0,1,12,8,mix(body,accent,.57));
  }
  if(frame===3){
    if(rear){
      rotor(d,p,0,0,24,5,-t);
      round(-43,-10,86,6,2,accent);round(-42,-10,84,4,2,snow);
    }
    mirror(d.c,()=>{
      shape(accent,30,-6,37,-30,41,-30,39,-4);
      line(stripe,4,37,-28,37,-24);
    });
    ellipse(0,-27,28,5,accent);ellipse(0,-30,27,4,snow);
    round(-27,-27,54,2,1,dark);
    for(let i=0;i<4;i++)ellipse(Math.sin(t*2+TAU*i/4)*25,-27,1.4,1,flare);
  }
}
