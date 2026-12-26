import {W,H,draw,canvasFor,random,mix,limit,lerp,grain,TAU,skyAt,terrain} from "./paint.js";

// An illustrated setting for a wind experiment. Its sky and scenery are illustrative.
export function heavens(d,p,seed=101){
  const {box,shape,linear,ellipse,glow,line}=d;
  const r=random(seed),h=p.hour;
  box(0,0,W,H,linear(0,0,0,290,p.zenith,p.sky,p.haze,p.horizon));
  const sunset=h>=16,morning=h<10;
  const daylight=h>=8&&h<=17;
  const x=daylight?140+(h-8)*62.8:(h<8?652-h*57:688-(h-18)*64);
  const y=daylight?57+125*Math.pow((h-12.5)/4.5,2):67+Math.abs(Math.min(h,24-h)-3)*8;
  const rim=sunset?693:204;
  glow(rim,227,268,p.horizon+"cf");
  glow(rim,226,176,p.sun+"70");
  for(let i=0;i<100;i++){
    const sx=r()*W,sy=r()*146,radius=.42+r()*1.03;
    d.c.globalAlpha=(1-p.light)*limit(1-sy/154);
    ellipse(sx,sy,radius,radius,"#ffffff");
    if(i%13===0){line("#e8faff",.74,sx-4,sy,sx+4,sy);line("#e8faff",.74,sx,sy-5,sx,sy+5)}
  }
  d.c.globalAlpha=1;
  if(daylight){
    glow(x,y,102,p.sun+"76");glow(x,y,51,p.sun+"8a");
    ellipse(x,y,25,25,"#fffadd");
    line("#fffade59",1.2,x-79,y+8,x+55,y+8);
  }else{
    glow(x,y,83,"#bbf8ff4a");glow(x,y,41,"#e4f7ff38");
    ellipse(x,y,18,18,"#e5f7ff");
    for(const [a,b,s] of [[3,-9,4.8],[10,-2,2],[-5,4,3.9],[-4,-3,1.6],[5,7,2.9],[-8,-9,1.6]]){
      ellipse(x+a,y+b,s,s*.84,"#a8cce34d");
    }
  }
  // Wispy stratified clouds and raking light.
  for(let i=0;i<28;i++){
    const cx=r()*1040-100,cy=22+r()*205,w=12+r()**2*235,t=(r()*7+.5)*(1-cy/345);
    const col=mix(p.horizon,p.zenith,(1-cy/245)*r()*.68);
    shape(col+"64",cx-w*.5,cy,cx-w*.2,cy-1.3,cx-w*.1,cy-t,cx+w*.23,cy-t*.67,
      cx+w*.31,cy-t*.22,cx+w,cy-1.1,cx+w*.1,cy+1.2);
    if(i%3===0)line(p.sun+"49",.5+r()*1.4,cx-w*.66,cy+3,cx+w*.37,cy+3);
  }
  if((sunset||morning)&&h>=6&&h<=18){
    for(let i=0;i<7;i++){
      const t=r()*210-110,dx=t*3.2;
      shape(linear(rim,220,rim+dx,30,p.sun+"32",p.sun+"00"),rim+t*.25,241,rim+dx,0,rim+dx+7+r()*32,0);
    }
  }
}
function brokenLine(corners,r,fuzz){
  const trace=[corners[0]];
  for(let i=1;i<corners.length;i++){
    const [x0,y0]=corners[i-1],[x1,y1]=corners[i];
    for(let x=x0+3+r()*4;x<x1-1;x+=2+r()*4){
      trace.push([x,lerp(y0,y1,(x-x0)/(x1-x0))+(r()-.5)*fuzz]);
    }
    trace.push([x1,y1]);
  }
  return trace.flat();
}
export function mountain(d,p,x,y,width,height,face,r,amount=1){
  const {shape,linear,line}=d,snow=mix(p.snow,p.horizon,.16),shade=mix(face,p.snow,.52);
  const right=mix(face,p.pine,.15);
  const corners=[[-.59,1],[-.34,.56],[-.295,.49],[-.22,.47],[-.104,.19],[-.065,.17],[0,0],[.089,.19],[.124,.21],[.17,.36],[.23,.39],[.42,.87],[.53,1.05]];
  const points=corners.map(([a,b])=>[x+a*width,y+b*height]);
  const upper=brokenLine(points,r,3.8);
  shape(linear(0,y,0,y+height,face,mix(face,p.haze,.32)),...upper,x+.53*width,y+height+32,x-.59*width,y+height+32);
  d.c.save();d.c.beginPath();
  for(let i=0;i<upper.length;i+=2)d.c.lineTo(upper[i],upper[i+1]);
  d.c.lineTo(x+.54*width,y+height+31);d.c.lineTo(x-.6*width,y+height+31);d.c.closePath();d.c.clip();
  shape(linear(0,y,0,y+height,right,right+"08"),x,y-6,x+width*.54,y-30,x+width*.54,y+height,
    x+width*.22,y+height,x+width*.12,y+height*.62,x+width*.08,y+height*.55,x+width*.06,y+height*.32);
  // Fractures fan from secondary peaks. A short snow cornice catches the upper edge.
  for(let i=2;i<points.length-2;i++){
    const [a,b]=points[i];
    const span=(r()*.32+.28)*(1-corners[i][1])+.12,sign=i<6?-1:1;
    const end=a+width*(r()*.185+.038)*sign;
    shape(i<6?p.snow+"24":right+"66",a,b-5,a+width*.036,b+height*.21,end,b+height*span,a+sign*width*.04,b+height*.22);
    if(i>9||i<3)continue;
    const bright=i<7?snow:shade;
    shape(bright+(amount===1?"cd":"87"),a-width*.045,b+11,a,b-11,a+width*.066,b+height*.032,
      a+width*.075,b+height*(.19+r()*.17)*amount,a+width*.029,b+height*.122*amount,
      a+width*.017,b+height*.174*amount,a,b+height*.078*amount,a-width*.047,b+height*.25*amount,
      a-width*.034,b+height*.117*amount,a-width*.12,b+height*.28*amount);
    for(let j=0;j<6;j++){
      const q=a+(r()-.5)*width*.16,t=b+height*(.074+r()*.33)*amount;
      line(bright+"75",.5+r()*1.5,q,t,q+sign*(2+r()*17),t+2+r()*8);
    }
  }
  shape(linear(0,y,0,y+height,p.haze+"00",p.haze+"5c"),x-width,y,x+width,y,x+width,y+height,x-width,y+height);
  d.c.restore();
}
export function fir(d,p,x,y,h,r,ink=p.pine,snow=true){
  const {shape,box,line}=d;
  const lean=(r()-.5)*.09,wide=.14+r()*.09,levels=h>76?9:h>36?7:5;
  const gleam=mix(ink,p.snow,.19);
  box(x-h*.018,y-h*.44,h*.033,h*.44,ink);
  for(let i=levels-1;i>=0;i--){
    const t=(i+.5)/levels,tip=(i-1)*.78/levels;
    const px=x+lean*h*(1-t),py=y-h*(1-.83*t),w=h*wide*(.22+t*.87),v=h*(1/levels+.078);
    shape(ink,px,py-v,px+w*.42,py-v*.36,px+w*.28,py-v*.36,px+w*1.12,py+1,
      px+w*.64,py-v*.06,px+w*.86,py+v*.15,px+w*.36,py+v*.059,px,py+v*.2,px-w,py+v*.17,
      px-w*.82,py,px-w*1.06,py+v*.029,px-w*.48,py-v*.4,px-w*.7,py-v*.3);
    shape(gleam,px,py-v,px-w*.36,py-v*.33,px-w,py,px-w*.33,py-v*.18,px-w*.1,py+.03*v);
    if(snow&&r()>.14){
      shape(mix(p.snow,ink,limit(.18+tip*.57)),px,py-v,px+w*.26,py-v*.38,px+w*.68,py-v*.14,px+.03*w,py-v*.45,
        px-.4*w,py-v*.12,px-w*1.08,py+.043*v,px-.64*w,py-v*.22,px-w*.72,py-v*.23,px-.39*w,py-v*.49);
    }
  }
  if(h>67)line(ink,1,x+lean*h,y-h*1.124,x+lean*h,y-h*.93);
}
function hill(d,p,r,base,height,color,treeline=0,phase=1){
  const points=[];
  const elev=x=>base+height*(.5*Math.sin(x/77+phase)+.53*Math.sin(x/142-phase)+.07*Math.cos(x/23));
  for(let x=-16;x<W+16;x+=4)points.push(x,elev(x)+r()*2);
  d.shape(d.linear(0,base-height,0,360,color,mix(color,p.haze,.3)),...points,W,H,0,H);
  if(treeline)for(let x=-10;x<W+12;x+=1.2+treeline*.11*r()){
    const y=elev(x),h=treeline*(.3+.74*r());
    d.shape(color,x-h*.24,y+5,x,y-h,x+h*.25,y+5);
  }
}
function windows(d,p,r,x,y,w,h,lit=false){
  for(let yy=y+5;yy<y+h-3;yy+=6){
    for(let xx=x+3;xx<x+w-3;xx+=5){
      const on=lit||r()>.64+p.light*.35;
      if(on||r()>.64)d.box(xx,yy,2.25,2.8,on?"#ffe19e":p.snow+"6b");
    }
  }
}
function buildings(d,p,r,y,back,poisson=.3){
  let x=-20;
  const col=back?p.mid:p.near;
  while(x<W+8){
    const w=10+r()**.7*32,h=(.3+r()*.71)*(23+Math.pow(Math.cos(.012*x+.6),2)*(back?83:65)),top=y-h;
    const face=mix(col,p.haze,r()*.19);
    d.box(x,top,w,h+3,face);d.box(x+w*.75,top,w*.25,h,col);
    d.box(x-1,top-1,w+2,1.5,mix(face,p.snow,.55));
    if(r()>.5)d.box(x+w*.21,top-4,w*.42,3,face);
    if(!back)windows(d,p,r,x,top,w*.75,h);
    if(r()<poisson)d.line(col,1.15,x+.68*w,top,x+.68*w,top-6-r()*12);
    x+=w+r()*2;
  }
}
function beacon(d,x,y,s){
  d.glow(x,y,8*s,"#ff5a4987");
  d.ellipse(x,y,1.6*s,1.6*s,"#ffb48c");
}
function seoul(d,p,r,id){
  const {shape,box,line,ellipse}=d;
  buildings(d,p,r,280,true);
  const x=202,y=198,col=mix(p.near,p.mid,.32);
  hill(d,p,r,256,25,col,5,2.6);
  shape(col,-10,295,[34,245,106,244,145,216],[195,184,222,193,250,212],[298,221,327,252,403,270],560,290);
  for(let i=0;i<40;i++){
    const q=i*7+58,t=y+(Math.abs(x-q)**1.52)*.028;
    shape(col,q-6,t+11,q,t-3-r()*7,q+4,t+13);
  }
  if(id!==108){buildings(d,p,r,315,false);return}
  shape(p.snow,x-5,y+3,x-2,y-84,x+2,y-84,x+6,y+3);
  box(x+.3,y-79,2.5,80,col);
  for(const [z,w,h] of [[-74,30,5],[-83,23,9],[-87,28,4],[-94,17,6]]){
    box(x-w/2,y+z,w,h,col);
    box(x-w/2,y+z,w,1.6,p.snow);
  }
  for(let i=0;i<5;i++)box(x-10+i*4.4,y-81,2.4,3.5,"#ffeaa5");
  line(col,2.5,x,y-94,x,y-145);
  for(let i=0;i<4;i++)box(x-2,y-124+i*9,4,4,"#f57962");
  ellipse(x,y-99,7,2,p.snow);beacon(d,x,y-145,.9);
  buildings(d,p,r,315,false);
}
function crossing(d,p,r){
  const {box,line,shape}=d,y=267;
  const deck=mix(p.near,p.far,.31),glint=mix(p.snow,p.horizon,.44);
  for(const x of [148,474]){
    for(const dx of [-7,7]){
      shape(deck,x+dx-3.3,y+39,x+dx-1.5,y-84,x+dx+1.5,y-84,x+dx+3.5,y+39);
      line(glint,1.3,x+dx-2,y-80,x+dx-2,y+21);
      beacon(d,x+dx,y-85,.65);
    }
    for(let i=0;i<4;i++)box(x-8,y-81+i*18,16,2.4,deck);
    for(let q=-149;q<=149;q+=13.2){
      const b=(1-(Math.abs(q)/163))**2;
      line(glint+"bc",.88,x+q,y-81*b-4,x+q,y);
    }
    line(glint,1.73,x-164,y-4,[x-81,y-4,x,y-82],[x+81,y-4,x+163,y-4]);
  }
  for(let i=0;i<11;i++){
    const x=21+i*48;
    box(x-2.7,y+4,5.5,38,deck);box(x-5,y+4,10.5,4,deck);
    line(deck,1,x,y,x,y-6);
    if(r()>p.light*.79)d.ellipse(x,y-6,1.5,1,"#ffd693");
  }
  box(0,y,640,5,deck);box(0,y,640,1.3,glint);
}
function lighthouse(d,p,x,y){
  const white=mix(p.snow,"#fff7dd",.4);
  d.at(x,y,1,0,()=>{
    d.shape(white,-13,0,-7,-61,7,-61,14,0);
    d.shape("#f15542",-9.8,-33,-8.5,-46,9,-46,10.2,-33);
    d.shape("#5e4f7c68",3,0,4,-61,7,-61,14,0);
    d.box(-13,-62,26,4,p.pine);d.box(-6.5,-75,13,12,p.pine);d.box(-5,-74,8,10,"#ffde90");
    d.box(-5,-15,7,15,p.near);
    d.shape("#e43d35",-10,-75,0,-83,10,-75);
    for(let i=-12;i<=13;i+=6)d.line(p.near,1,i,-62,i,-70);
    d.line(p.near,1,-12,-69,12,-69);
    d.line(p.near,1,0,-83,0,-88);
    d.glow(-2,-69,32,"#ffd683d9");d.ellipse(-2,-69,3,3,"#fff8d7");
    d.shape(d.linear(0,-69,160,-65,"#ffe88d6e","#fff3bf00"),0,-69,145,-86,150,-47);
  });
}
function sea(d,p,r,kind,id){
  const {line,box,shape,linear}=d;
  const city=kind==="harbor";
  hill(d,p,r,266,22,p.far,0,3);
  if(city)buildings(d,p,r,268,true);
  else for(let i=0;i<4;i++){
    const x=(i+.71)*212,y=267;
    shape(p.far,x-116,y,[x-14,y-11,x-36,y-28,x,y-29],[x+45,y-34,x+27,y-16,x+117,y],x+135,y+13,x-119,y+13);
  }
  box(0,268,W,152,linear(0,266,0,388,p.mid,mix(p.near,p.zenith,.81)));
  const light=p.hour<11?243:p.hour>15?695:419;
  for(let i=0;i<560;i++){
    const x=r()*W,y=269+r()**1.54*117,w=3+r()**1.65*(10+(y-267)*.69),t=1-Math.abs(x-light)/119;
    const col=t>r()?p.sun:(r()>.56?p.horizon:p.near);
    box(x,y,w,.5+r()*1.5,col+(t>.71?"b2":"56"));
  }
  if(city)crossing(d,p,r);
  else{
    const x=167,y=282;
    if(id===115){
      // A steep, snowy island coast instead of the low lighthouse headland.
      shape(p.mid,0,291,0,161,31,178,48,165,82,209,124,205,161,254,187,281);
      shape(p.near,0,290,0,185,34,194,67,237,76,219,101,230,126,259,153,258,183,292);
      shape(p.snow,0,161,27,176,48,161,82,207,124,201,168,259,123,222,108,232,81,218,58,223,45,199,29,187,0,182);
      for(let j=0;j<22;j++)fir(d,p,13+j*5,251+r()*17+j*.65,14+r()*23,r,p.pine);
      shape(p.mid,207,278,221,267,227,241,238,229,246,252,255,260,266,277);
      shape(p.snow,224,257,228,239,239,225,247,255,238,245,233,251);
    }
    shape(p.near,-5,y+46,19,y+16,x-61,y+2,x-31,y-6,x+32,y-4,x+92,y+9,x+103,y+28,x+146,y+35,-5,y+48);
    shape(p.snow,x-111,y+14,x-31,y-9,x+34,y-7,x+93,y+7,x+29,y+3,x-36,y+1);
    if(id===115){
      for(const [a,b] of [[46,267],[98,272],[145,281],[191,284]])lodge(d,p,a,b,.37,r);
      line(p.near,4,114,283,232,286);line(p.snow,1.5,115,281,231,284);
    }else lighthouse(d,p,x,y);
    for(let i=0;i<5;i++){
      const a=x+101+r()*92,b=y-114+r()*32;
      line(p.near,1.8,a-9,b-3,[a-4,b-4,a,b],[a+1,b-4,a+7,b-5]);
    }
  }
}
function lodge(d,p,x,y,scale,r){
  d.at(x,y,scale,0,()=>{
    const {shape,line,box}=d,w=80,brown=mix(p.near,"#622f37",.42),roof=mix(p.shadow,p.near,.52);
    box(-w/2,-33,w,33,brown);
    shape(roof,-49,-32,-23,-59,53,-59,27,-32);
    shape(mix(p.snow,p.horizon,.27),-50,-33,-24,-61,55,-61,29,-33);
    shape(mix(p.near,"#763740",.42),18,-33,53,-61,80,-31,80,0,18,0);
    shape(p.pine,17,-30,51,-61,82,-31,82,-24,51,-52,17,-20);
    line(p.snow,5.5,12,-32,51,-61,82,-31);
    for(let i=-32;i<19;i+=18)box(i,-27,1.25,27,p.pine);
    for(const t of [-28,-9,38,61]){
      box(t,-23,11,13,p.pine);box(t+1,-22,8,10,"#ffe79a");
      line(brown,1.3,t+5,-23,t+5,-11);
      line(p.snow,2,t-1,-10,t+11,-10);d.glow(t+3,-18,16,"#ffb2617e");
    }
    box(-9,-66,10,15,p.near);box(-10,-69,13,4,p.snow);
    for(let i=0;i<8;i++)d.ellipse(-4+i*4.6,-71-i*(1+r()*1.6),3+r()*6,2+i*.47,p.snow+"36");
  });
}
function pasture(d,p,r,kind){
  const low=kind==="country";
  if(low){
    hill(d,p,r,255,35,p.mid,10,5);
    hill(d,p,r,289,32,p.near,21,4);
  }else{
    mountain(d,p,719,126,559,162,p.mid,r);
    mountain(d,p,165,114,584,201,p.mid,r);
    mountain(d,p,378,180,531,137,p.mid,r,.58);
    hill(d,p,r,277,31,p.near,9,3.8);
  }
  const {shape,line}=d;
  const edge=mix(p.snow,p.shadow,.39);
  shape(edge,-5,254,[86,226,214,285,335,308],[495,340,638,232,896,267],896,413,-5,398);
  shape(p.shade,-5,250,[105,229,221,279,357,317],[253,307,112,260,-5,291]);
  shape(p.shadow+"8d",442,319,[628,299,696,244,896,267],893,303,[679,259,606,329,442,347]);
  for(let i=0;i<18;i++){
    const x=r()*607-65,y=281+r()*52+.1*x;
    line(p.snow+"85",1.5,x,y,x+5+r()*41,y+1+r()*5);
  }
  for(let i=0;i<43;i++){
    const x=r()*W;
    if(x<282||x>470)fir(d,p,x,301+Math.sin(x*.02)*15+r()*13,12+r()*35,r,p.near,true);
  }
  if(low){
    for(const [x,y,k] of [[277,309,.52],[202,294,.86],[126,302,.62],[580,305,.47],[679,325,.71],[821,342,1]])lodge(d,p,x,y,k,r);
  }else{
    lodge(d,p,198,306,.79,r);
    lodge(d,p,129,309,.51,r);
  }
}
export function turbine(d,p,x,y,h,angle){
  const pole=mix(p.snow,p.horizon,.5);
  d.at(x,y,h/100,0,()=>{
    d.shape(pole,-3.2,0,-.9,-100,.9,-100,3.2,0);
    d.shape(p.shadow,0,0,0,-100,.9,-100,3.2,0);
    d.at(0,-100,1,angle,()=>{
      for(let i=0;i<3;i++){
        d.shape(pole,0,2,-2,-13,1,-67,3,-20,2,-4);
        d.c.rotate(TAU/3);
      }
      d.ellipse(0,0,3.4,3.4,p.shadow);d.ellipse(-.7,-.8,2.6,2.6,pole);
    });
  });
}
function drifts(d,p,r,kind){
  const urban=kind==="city",water=kind==="island"||kind==="harbor";
  const {shape,line,ellipse,linear}=d;
  const layer=water?354:322,ink=mix(p.near,p.pine,.51);
  shape(ink,-12,layer-18,[240,layer+18,238,layer+41,467,layer+27],[702,layer+14,776,layer-45,887,layer-19],900,527,-10,525);
  if(!urban&&!water){
    for(let i=0;i<52;i++){
      const x=r()*W,y=336+17*Math.sin(x/134-1);
      fir(d,p,x,y,r()*31+19,r,ink);
    }
  }
  // Patches of fresh snow, an observation fence and needles at the near edge.
  shape(linear(0,316,0,500,p.shade,mix(p.snow,p.horizon,.12)),0,layer-16,[182,layer+32,266,359,461,355],[661,331,647,layer+32,900,layer-8],920,507,0,507);
  shape(p.shadow+"99",23,413,[133,389,186,350,468,352],[289,380,203,437,23,445]);
  shape(p.snow,0,365,[271,366,282,395,476,366],[644,344,736,348,886,360],889,501,-2,501);
  shape(p.shade,0,399,[194,360,275,415,417,411],[309,436,193,404,133,455],0,469);
  shape(p.shade+"c6",432,500,[578,480,623,422,880,425],891,517);
  shape(p.shadow+"56",550,499,[693,460,734,461,904,451],903,475);
  if(!urban&&!water){
    for(const [x,y,s] of [[30,368,163],[85,353,118],[4,378,123],[145,353,45],[794,358,95],[868,388,187],[829,375,133]])fir(d,p,x,y,s,r);
  }else{
    for(const [x,y,s] of [[4,376,98],[50,381,66],[889,388,134],[831,371,70]])fir(d,p,x,y,s,r);
  }
  for(const side of [0,1]){
    d.c.save();if(side){d.c.translate(W,0);d.c.scale(-1,1)}
    const max=side?3:5;
    for(let i=0;i<max;i++){
      const x=i*49-7,y=394-i*2.4;
      d.round(x-4,y-40,9,44,2,p.pine);
      d.round(x-5,y-42,11,5,2,p.snow);
      if(i<max-1){
        line(p.near,3,x,y-31,[x+26,y-10,x+49,y-34]);
        line(p.near,2,x,y-14,[x+26,y-1,x+49,y-17]);
        line(p.snow,1.2,x,y-33,[x+26,y-12,x+49,y-36]);
      }
    }
    d.c.restore();
  }
  for(let i=0;i<143;i++){
    const x=r()*W,y=368+r()*141;
    ellipse(x,y,.8+r()**2*10,.54+r()*1.3,(r()>.35?"#ffffff":p.shadow)+(i%3?"65":"9a"),(r()-.5)*.18);
  }
  for(let i=0;i<27;i++){
    const x=r()*W,y=404+r()*104;
    if(x>195&&x<714)continue;
    for(let j=0;j<4;j++)line(p.near+"98",.9+r()*1.8,x,y,x-9+19*r(),y-3-r()*13);
    ellipse(x,y+2,7+r()*9,3.5,p.snow);
  }
}
export function paintLandscape(d,p,kind,id){
  const r=random(id*31+73);
  heavens(d,p,id+457);
  mountain(d,p,481,149,521,117,p.far,r,.44);
  mountain(d,p,77,158,502,119,p.far,r,.49);
  mountain(d,p,835,178,540,125,p.far,r,.54);
  hill(d,p,r,230,20,p.far,0,2.6);
  if(kind==="city")seoul(d,p,r,id);
  else if(kind==="island"||kind==="harbor")sea(d,p,r,kind,id);
  else pasture(d,p,r,kind);
  drifts(d,p,r,kind);
  grain(d,W,H,.055,id);
}
export function landscape(station,hour,scale){
  const kind=terrain(station),p=skyAt(hour),base=canvasFor(W,H,scale);
  paintLandscape(draw(base),p,kind,station);
  return {kind,p,base:base.canvas};
}
