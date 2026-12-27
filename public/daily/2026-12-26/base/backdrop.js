import {draw,random,mix,lerp,TAU,limit} from "../paint.js";

// Painted scenery outside the base. The daily readings drive the wind
// inside the scene. No claim about the horizon or actual cloud cover.
function skyline(c,y0,high,seed,tint,shine,dark,light,w){
  const r=random(seed);
  const pts=[[-100,y0+high*(r()-.58)]];
  let x=-100,t=0;
  while(x<w+100){
    x+=high*(.44+.97*r());
    t++;
    pts.push([x,y0+high*(t%2?r()*.8:.32-r()*.97)]);
  }
  const d=draw(c);
  const spans=[pts[0]];
  for(let i=1;i<pts.length;i++){
    const [x,y]=pts[i-1],[u,v]=pts[i];
    for(let j=1;j<=23;j++){
      const at=j/23,m=Math.sin(at*Math.PI);
      spans.push([lerp(x,u,at),lerp(y,v,at)+m*high*((r()-.5)*.086+.076*Math.cos(at*TAU*2))]);
    }
  }
  const floor=y0+high*4;
  d.shape(tint,...spans.flat(),w+100,floor,-100,floor);
  for(let j=1;j<spans.length;j++){
    const [x,y]=spans[j-1],[u,v]=spans[j];
    const sun=light*(v-y)>0;
    const q=r(),k=sun?shine:dark;
    c.globalAlpha=sun?.11+.15*q:.08+.11*q;
    d.shape(k,x,y,u,v,x+(sun?-1:1)*high*(.096+q*.18),Math.max(y,v)+high*(.24+.62*r()));
    c.globalAlpha=.3;
    if(q>.26)d.shape(k,x,y,u,v,u+4,(v+2.1+q*3));
  }
  c.globalAlpha=1;
}

export function backdrop(c,s,px,py){
  c.save();
  c.scale(px/1000,py/650);
  const d=draw(c),r=random(422);
  const {warm,night}=s;
  const tone=(day,dawn,evening)=>mix(mix(day,dawn,warm),evening,night);
  const crown=tone("#2273bd","#6f6098","#071831");
  const mid=tone("#9edff6","#ffb189","#285782");
  const fog=tone("#bcdef5","#c490ab","#1a3659");
  const floor=tone("#2d69a0","#48457e","#04132b");
  const sun=tone("#f9ffff","#ffe5ad","#d5edff");
  const side=s.hour>=15?-1:1;
  const x=side===1?842:158;
  const y=lerp(72,171,warm);
  d.box(0,0,1000,650,d.linear(0,0,0,650,crown,[.245,mid],[.46,fog],floor));
  d.glow(x,y,381,tone("#e9fbff","#ffcb8a","#84bcef")+(night>.43?"39":"a9"));
  const count=Math.round(188*night+37*warm);
  for(let i=0;i<count;i++){
    const x=r()*1000,y=r()*182,a=.4+1.11*r();
    c.globalAlpha=r()*.62+.22;
    d.ellipse(x,y,a,a,"#f2fcff");
    if(a>1.34){
      d.line("#c7edff",.84,x-3,y,x+3,y);
      d.line("#c7edff",.84,x,y-3.1,x,y+3.1);
    }
  }
  c.globalAlpha=1;
  if(night>.27){
    const aurora=d.linear(0,0,0,175,"#9ae2ed00","#5af9d743","#1bb6cd00");
    d.shape(aurora,-64,90,[137,172,154,-20,348,50],[517,117,628,93,771,10],[872,-31,951,22,1016,9],
      1016,-44,[819,-75,717,68,576,32],[317,-36,179,67,-30,50]);
  }
  d.glow(x,y,101,sun+(night>.43?"27":"64"));
  c.save();c.translate(x,y);c.scale(1,px/py*.65);
  if(night>.42){
    c.beginPath();
    c.arc(0,0,24,.83,4.46);
    c.bezierCurveTo(-20,3,0,22,24*Math.cos(.83),24*Math.sin(.83));
    c.fillStyle=sun;c.fill();
  }else d.ellipse(0,0,24,24,sun);
  c.restore();
  const pale=tone("#fcfbff","#fff5d7","#6ba9dd");
  for(let j=0;j<33;j++){
    const a=r()*1180-68,h=69+r()*152,w=24+83*r();
    c.globalAlpha=.045+.28*r()*(1-night*.54);
    d.ellipse(a,h,w,1.45+r()*3,pale);
    if(j%2===0)d.ellipse(a+w*.37,h-3,w*.61,4.35,pale);
  }
  c.globalAlpha=1;
  const snow=tone("#d8f8ff","#ffe3c5","#447dba");
  skyline(c,214,92,951,mix(s.deep,mid,.531),snow,s.deep,side,1000);
  skyline(c,272,124,452,tone("#71aada","#947dab","#173b68"),snow,floor,side,1000);
  skyline(c,329,158,8451,tone("#568ecd","#7b689c","#0d294a"),snow,floor,side,1000);
  d.box(0,165,1000,486,d.linear(0,165,0,632,fog+"00",[.446,fog+"e6"],floor));
  const cloudLight=tone("#def5f9","#eac7db","#1e4979");
  const drifts=random(6211);
  for(let k=0;k<3;k++){
    for(let i=0;i<23;i++){
      const x=-54+51*i,y=340+k*123+drifts()*64;
      const sx=72+118*drifts(),sy=29+drifts()*42;
      c.globalAlpha=.064+drifts()*.079;
      d.ellipse(x,y,sx,sy,d.linear(0,y-sy,0,y+sy,cloudLight,fog+"00"));
    }
  }
  c.globalAlpha=1;
  d.box(0,0,1000,650,d.radial(510,282,657,"#0d1c3900",[.67,"#0d1c3910"],"#06172e6a"));
  c.save();
  c.translate(503,509);c.rotate(.153);c.scale(1,.38);
  d.box(-470,-455,940,921,d.radial(0,0,443,"#061737d7","#04132c87","#06153100"));
  c.restore();
  c.restore();
}
export function iceDust(c,s,view,t){
  const {w,h}=view,unit=Math.min(w/650,h/390);
  c.clearRect(0,0,w,h);
  const rand=random(4622);
  const speed=.05+s.force*.026;
  const count=Math.round(49+limit((11-(s.feel??80))/260)*66);
  const fly=Math.cos(view.lens.yaw)*s.east-Math.sin(view.lens.yaw)*s.south;
  const sweep=fly*speed;
  for(let i=0;i<count;i++){
    const a=rand(),b=rand(),l=.51+rand(),q=rand()*TAU;
    const x=(a+4+t*sweep*l*.244+Math.sin(q+t*.63)*.012)%1;
    const y=(b+t*(.029+.044*l)+Math.cos(q+t*.31)*.01)%1;
    c.beginPath();c.fillStyle="rgba(236,254,255,"+(.115+.195*l)+")";
    c.ellipse(((x+1)%1)*w,y*h,(.73+Math.abs(sweep)*1.17)*l*unit,.74*l*unit,-.23*Math.sign(fly),0,TAU);
    c.fill();
  }
}
