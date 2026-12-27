// Inked layers for the postcard. The camera follows the train, shifting nearer
// subjects more quickly. All landmarks are illustrations, never observations.
import {draw,random,mix,limit,skyAt,terrain,TAU} from "../paint.js";
import {fir,mountain} from "../landscape.js";
import {bridge,engine,trail} from "./train.js";

const {cos,sin,abs}=Math;
const wide=720,foot=955;
function layer(w,h,y,ratio,paint){
  const canvas=document.createElement("canvas");
  canvas.width=Math.ceil(w*ratio);canvas.height=Math.ceil(h*ratio);
  const c=canvas.getContext("2d");
  c.scale(canvas.width/w,canvas.height/h);c.translate(0,-y);
  paint(draw(c));
  const show=(d,x=0)=>d.c.drawImage(canvas,-x,y,w,h);
  show.dispose=()=>{canvas.width=canvas.height=1};
  return show;
}
function sky(d,p,r,sun){
  const {shape,ellipse,box,linear,glow,line}=d;
  const top=mix("#0b1a43",p.zenith,.37),ink=mix("#172451",p.sky,.38);
  box(0,0,wide,foot,linear(0,0,0,683,top,ink,[.57,mix(p.sky,p.zenith,.35)],[.82,p.haze],p.horizon));
  // The top is deliberately dark for the large display type, even at noon.
  box(0,0,wide,510,linear(0,0,0,510,"#0d20492a",[.64,"#131d4163"],[.83,"#20234769"],"#10173b00"));
  const night=p.hour<6||p.hour>18;
  const haze=p.hour<9||p.hour>=16;
  for(let i=0;i<94;i++){
    const x=r()*wide,y=46+r()*506,w=.58+r()*1.53;
    if(y<451&&abs(x-360)<253)continue;
    ellipse(x,y,w,w,night?"#fffbdca8":"#d8f8ff70");
    if(i%7===0)for(let j=0;j<2;j++)line("#f8ffe399",1.54,x-j*6,y-(1-j)*7,x+j*6,y+(1-j)*7);
  }
  const rim=sun.x,alt=sun.y;
  glow(rim,alt,224,p.sun+(night?"44":"8e"));
  glow(rim,alt,118,p.sun+"52");
  ellipse(rim,alt,sun.r,sun.r,night?"#fff9da":"#fff1ae");
  if(night){
    ellipse(rim+19,alt-11,sun.r-7,sun.r-7,mix(p.haze,p.sky,.32));
    glow(rim+10,alt,67,"#84c8ff33");
  }else{
    ellipse(rim-3,alt-5,sun.r-6,sun.r-6,"#fff8cb");
  }
  for(let i=0;i<57;i++){
    const x=r()*949-116,y=442+r()*180,w=27+175*r()**1.6,h=(2.9+r()*7.8)*(y-400)/181;
    const c=mix(p.haze,haze&&!night?"#ffbaac":p.horizon,r());
    shape(c+(night?"35":"6f"),x-w*.82,y,[x-w*.6,y-h*.16,x-w*.38,y-h*.4],x-w*.27,y-h*.79,
      x-w*.08,y-h*.71,x+w*.05,y-h,x+w*.21,y-h*.55,x+w*.46,y-h*.45,x+w*.61,y-1,
      x+w,y+1,x+w*.18,y+h*.22);
    if(i%3===1)line(p.sun+"58",.63+r()*1.4,x-w*.5,y+2.7,x+w*.63,y+2.7);
  }
}
function range(d,r,x0,x1,base,h,p,col,withPines){
  const a=r()*TAU,b=r()*TAU;
  const height=x=>base-h*(.51+.19*sin(x*.021+b)+.31*cos(x*.0124+a)+.052*cos(x*.061));
  const path=[x0,950];
  for(let x=x0;x<=x1+4;x+=4)path.push(x,height(x)+r()*5);
  path.push(x1+6,950);
  d.shape(col,...path);
  if(withPines)for(let x=x0;x<x1;x+=3+r()*4){
    const y=height(x),s=5+r()*21;
    d.shape(col,x-6,y+7,x,y-s,x+6,y+7);
    if(r()>.7)d.line(p.snow+"85",1,x,y-s+3,x-4,y-s*.27);
  }
}
function ranges(d,p,r,kind,id){
  const coast=kind==="island"||kind==="harbor";
  const alpine=kind==="ridge";
  if(!coast){
    range(d,r,-10,956,698,147,p,mix(p.far,p.horizon,.43),false);
    for(let i=0;i<5;i++){
      const x=-53+i*243+r()*108;
      const high=alpine?198:130;
      const h=high*(.66+.46*r());
      mountain(d,p,x,714-h,380+r()*239,h,p.far,r,alpine?1:.39);
    }
    range(d,r,-6,956,704,alpine?95:64,p,p.mid,true);
  }else{
    if(kind==="island"&&[184,185,188,189].includes(id)){
      mountain(d,p,551,526,1120,179,p.far,r,.67);
    }
    for(let i=0;i<6;i++){
      const x=i*207-23*r(),h=14+r()**2*49;
      d.shape(i%2?p.mid:p.far,x-154,662,[x-122,645,x-56,660-h,x,660-h],[x+49,657-h,x+42,648,x+144,663],x+144,713,x-158,713);
    }
    d.box(0,660,956,296,d.linear(0,660,0,893,p.mid,mix(p.zenith,p.near,.46)));
    for(let i=0;i<500;i++){
      const x=r()*949,y=662+r()**1.55*168;
      d.box(x,y,2+r()*27,.7+1.77*r(),r()>.41?p.horizon+"84":p.near+"6a");
    }
  }
}

function district(d,p,r,from,to,ground,tall,depth){
  const {box,line,ellipse}=d;
  const tint=depth?p.near:p.mid;
  for(let x=from;x<to;){
    const w=15+r()*30,y=ground-29-(.54+.46*cos(x*.029))*tall*r();
    const face=mix(tint,p.horizon,.08+r()*.26);
    const side=mix(tint,p.pine,r()*.73);
    box(x,y,w,ground-y,face);box(x+w*.72,y,w*.28,ground-y,side);
    box(x-1,y-3,w+2,3,p.snow);
    if(r()>.42)box(x+w*.36,y-7,w*.58,6,face);
    if(r()>.72){
      line(side,1.3,x+w*.52,y,x+w*.52,y-18);ellipse(x+w*.52,y-18,1.7,1.7,"#ff8669");
    }
    for(let x1=x+4;x1<x+w*.63;x1+=6.7)for(let y1=y+5;y1<ground-3;y1+=9){
      const on=r()>.47+p.light*.3;
      box(x1,y1,3.1,5.3,on?(r()>.6?"#fff4b3":"#ffbd76"):side);
    }
    x+=w+r()*4;
  }
}
function skyline(d,p,r,id){
  const {box,shape,ellipse,line,glow}=d;
  district(d,p,r,-10,1226,714,108,false);
  if(id===108){
    // Seoul. A ridge and a broadcast mast.
    const x=608,y=622,c=mix(p.near,p.mid,.42);
    shape(c,x-238,y+89,[x-146,y+54,x-129,y+15,x-48,y+6],[x+66,y-34,x+145,y+75,x+240,y+88],x+245,763,x-241,763);
    for(let i=-82;i<=90;i+=5){
      const b=y+abs(i)*.24,h=3+r()*10;
      shape(c,x+i-5,b+13,x+i,b-h,x+i+6,b+13);
    }
    shape(p.snow,x-7,y+4,x-2,y-81,x+3,y-81,x+8,y+4);
    box(x+1,y-79,3,79,c);
    for(const [z,w,h] of [[-74,35,6],[-86,30,12],[-91,37,5],[-99,21,6]]){
      box(x-w/2,y+z,w,h,c);box(x-w/2,y+z,w,1.5,p.snow);
    }
    for(let i=0;i<6;i++)box(x-12.7+i*4.5,y-83,3,5,p.sun);
    line(c,2.8,x,y-99,x,y-161);
    for(let i=0;i<5;i++)box(x-2,y-150+i*10,4,5,"#f6776e");
    ellipse(x,y-105,9,2,p.snow);glow(x,y-162,14,"#ff9966a8");ellipse(x,y-161,2.7,2.7,"#ffab69");
  }
  district(d,p,r,-29,1226,764,119,true);
  box(0,762,1226,166,p.near);
}
function crossing(d,p,r,x){
  const {line,box,shape,ellipse}=d;
  const main=mix(p.near,p.zenith,.26),sky=mix(p.horizon,p.snow,.36);
  const y=680;
  for(const pier of [x,x+420]){
    shape(main,pier-9,719,pier-4,529,pier+4,529,pier+9,719);
    line(sky,2.7,pier-4,530,pier-7,707);
    for(let dy=0;dy<4;dy++)box(pier-6,533+22*dy,12,4,main);
    for(let dx=-202;dx<205;dx+=12){
      const h=139*(1-abs(dx)/210)**2;
      line(sky+"bf",1.45,pier+dx,y-7-h,pier+dx,y);
    }
    line(sky,2.7,pier-210,y-7,[pier-101,y-7,pier,y-146],[pier+101,y-7,pier+210,y-7]);
    ellipse(pier,529,3.2,3.2,"#ff9171");
  }
  box(x-276,y,973,8,main);box(x-271,y,976,2,sky);
  for(let i=0;i<28;i++){
    const a=x-263+34*i;
    line(main,2,a,y,a,y-9);ellipse(a,y-9,2,2,p.sun);
    if(i%3===0)box(a-4,y+5,9,34,main);
  }
  district(d,p,r,-9,x-179,y,104,true);district(d,p,r,x+638,1226,y,86,true);
}

function light(d,p,x,y){
  const {shape,line,round,box,glow,ellipse}=d;
  shape(p.near,x-207,y+67,x-90,y+6,x-23,y-4,x+52,y+2,x+92,y+19,x+122,y+22,x+192,y+67);
  shape(p.shade,x-124,y+27,x-35,y-6,x+65,y+3,x+131,y+27,x+36,y+14,x-32,y+20);
  shape("#fff4d8",x-23,y,x-13,y-111,x+13,y-111,x+22,y);
  shape("#df413d",x-20,y-36,x-16,y-69,x+16,y-69,x+20,y-36);
  shape("#43548759",x+4,y-108,x+13,y-108,x+23,y,x+8,y);
  box(x-7,y-24,14,24,p.near);round(x-27,y-115,54,8,2,p.pine);
  for(let i=-25;i<=25;i+=10)line(p.pine,1.4,x+i,y-115,x+i,y-128);
  line(p.pine,1.6,x-26,y-127,x+26,y-127);
  box(x-11,y-139,22,25,p.pine);box(x-8,y-139,16,23,"#ffe978");
  shape("#d63838",x-18,y-139,x,y-155,x+19,y-139);
  line(p.pine,2,x,y-155,x,y-165);
  ellipse(x,y-166,3,3,"#ff9560");
  glow(x,y-126,58,"#fff177bd");
  shape(d.linear(x,0,x+337,0,"#fff799a1","#fffada00"),x,y-136,x+299,y-173,x+346,y-64,x,y-119);
}
function town(d,p,r,id,kind){
  if(kind==="city"){skyline(d,p,r,id);return}
  if(kind==="harbor"){crossing(d,p,r,208+r()*180);return}
  if(kind==="island"){
    for(let i=0;i<7;i++){
      const x=i*214+r()*22,y=676+r()*53;
      d.shape(p.pine,x-43,y-5,x+40,y-5,x+25,y+5,x-25,y+5);
      d.box(x-2,y-48,3,44,p.near);
      d.shape(p.snow,x-33,y-10,x-5,y-47,x-5,y-10);
      d.shape(p.horizon,x+5,y-44,x+28,y-11,x+5,y-11);
    }
    light(d,p,352,665);light(d,p,1080,691);
    return;
  }
  range(d,r,-4,1226,761,110,p,p.near,true);
  for(let i=0;i<41;i++){
    const x=i*32+r()*29,y=753+r()*34,w=32+r()*51,h=20+r()*29;
    d.box(x,y-h,w,h,p.pine);
    d.box(x+w*.12,y-h,w*.84,h,mix(p.snow,p.shade,.3));
    const tilt=kind==="ridge"?h*.72:15;
    d.shape(p.near,x-8,y-h,x+w*.33,y-h-tilt,x+w*.79,y-h-tilt,x+w+8,y-h);
    d.line(p.snow,5,x-8,y-h-3,x+w*.33,y-h-tilt-3,x+w*.79,y-h-tilt-3,x+w+8,y-h-3);
    d.line(p.near,5,x+21,y-h-9,x+21,y-h-tilt-11);
    for(let j=0;j<3;j++){
      d.box(x+10+j*w*.25,y-20,9,13,p.near);
      d.box(x+11+j*w*.25,y-19,6,10,p.sun);
    }
  }
  for(let i=0;i<54;i++)fir(d,p,r()*1230,811,33+r()*86,r,p.pine);
  d.box(0,795,1230,159,p.pine);
}
function farm(d,p,x,y,h,a){
  const {box,shape,ellipse,at,glow}=d;
  at(x,y,h/139,0,()=>{
    shape(p.snow,-5,0,-1.8,-139,2,-139,5.6,0);box(0,-138,2,138,p.shade);
    for(let i=0;i<3;i++)at(0,-139,1,a+TAU*i/3,()=>{
      shape("#fffbde",-1,-3,-5,-19,-3,-56,1,-86,2,-35,1,-5);
      shape("#ed7c5e",-1.4,-68,1,-86,1.3,-68);
    });
    ellipse(0,-139,5.7,5.7,p.snow);ellipse(0,-139,2.5,2.5,"#ff7d55");
    glow(0,-139,12,"#ffa7504f");
  });
}

function birds(d,p,t,phase){
  for(let i=0;i<6;i++){
    const x=725+phase+29*i-t*67,y=511+6*i+sin(t*1.63+i)*6+(i*89%51);
    const f=sin(t*4.8+.23*i)*6;
    d.line(p.pine,2.7,x-9,y+f,[x-4,y-2,x,y+1],[x+4,y-2,x+9,y+f]);
  }
}
function cap(d,p,kind,id){
  const r=random(id*22);
  range(d,r,-16,1930,966,49,p,p.near,false);
  for(let i=0;i<30;i++){
    const x=r()*1950;
    if(kind==="island"||kind==="harbor"){
      const y=932+r()*49;
      d.shape(p.pine,x-68,y+20,x-20,y-1,x+19,y-14,x+71,y+20);
      if(i%2===0)d.shape(p.shade,x-21,y-1,x+19,y-15,x+42,y-1,x+18,y-7);
    }else{
      fir(d,p,x,979,32+r()*73,r,p.pine);
      fir(d,p,x-19,981,27+r()*52,r,p.pine);
    }
  }
}
export function setting(story,ratio=1){
  const {id,hour,train,speed}=story;
  const p=skyAt(hour),kind=terrain(id),r=random(id*81);
  const coast=kind==="island"||kind==="harbor",high=kind==="ridge";
  const sun={x:story.music?(id%3===0?136:549):hour<12?548:132,y:524+r()*31,r:41+r()*17};
  const air=layer(wide,foot,0,ratio,d=>sky(d,p,r,sun));
  const far=layer(935,499,456,ratio,d=>ranges(d,p,r,kind,id));
  const middle=layer(1220,511,444,ratio,d=>town(d,p,r,id,kind));
  const close=layer(1920,114,841,ratio,d=>cap(d,p,kind,id));
  // The train travels at a constant speed in local units. Offset the bridge
  // by the same distance as the wheel rims, even during a camera push.
  const paint=(d,t)=>{
    const z=1.037+.193*cos(t*Math.PI/8);
    const x=466+42*sin(t*.65)+22*cos(t*.29);
    const y=854+13*cos(t*Math.PI/8)-10*sin(t*.95);
    const dist=t*205;
    const shift=t*30.6;
    air(d);far(d,t*12.5);middle(d,shift);
    if(high||kind==="country")for(let i=0;i<6;i++){
      const h=high?100+53*(.5+.5*cos(id+i*3)):73+22*sin(id+3*i);
      farm(d,p,157+i*213-shift,716+sin(i+2)*17,h,i-t*(.48+limit((speed??30)*.008,0,1.12)));
    }
    if(coast||kind==="city")birds(d,p,t,id%195);
    bridge(d,y,dist-x/z,z,coast||kind==="city");
    trail(d,x,y,z,t,speed,p.light);engine(d,x,y,z,t,dist,train);
    close(d,t*74.5);
  };
  paint.dispose=()=>{for(const show of [air,far,middle,close])show.dispose()};
  return paint;
}

const lights=[[0,1],[5,1],[7,7],[9,12],[15,12],[17,17],[19,21],[24,21]];
// One time zone per panel, with a smooth handover of the light at dawn and
// dusk. The cache is bounded to the two neighbouring times even while seeking.
export function dayTrip(s,ratio){
  const buffers=new Map();
  const blend=document.createElement("canvas");
  blend.width=720*ratio;blend.height=956*ratio;
  const ctx=blend.getContext("2d");
  ctx.scale(ratio,ratio);
  const ink=draw(ctx);
  const get=h=>{
    if(!buffers.has(h)){
      const speed=s.site.now[h]?.[2]??40;
      buffers.set(h,setting({...s,hour:h,speed},ratio));
    }
    return buffers.get(h);
  };
  const stage=(d,t)=>{
    const time=limit(t*1.5,0,23.999);
    const i=lights.findIndex(x=>x[0]>time);
    const [from,a]=lights[i-1],[to,b]=lights[i];
    for(const [h,view] of buffers){
      if(h!==a&&h!==b){view.dispose();buffers.delete(h)}
    }
    get(a)(d,t);
    if(a!==b){
      get(b)(ink,t);
      d.c.save();d.c.globalAlpha=.5-.5*cos(Math.PI*(time-from)/(to-from));
      d.c.drawImage(blend,0,0,720,956);d.c.restore();
    }
  };
  stage.dispose=()=>{
    for(const view of buffers.values())view.dispose();
    buffers.clear();blend.width=blend.height=1;
  };
  return stage;
}
