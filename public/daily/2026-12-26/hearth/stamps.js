import {draw,random,TAU,mix} from "../paint.js";

// Tiny original prints for the fictional letters, composed in a 200x156
// frame. Symbols evoke the story rather than documenting a real skyline.
const paper="#fff6d6",white="#fffaf1",blue="#183c50",rose="#d94730",gold="#ffc355";
const inks=[
  ["#ec613a","#ffcd7c","#a14b4f","#582d4e"],
  ["#117f8c","#6bd0c6","#176d8d","#12446a"],
  ["#304069","#8063b8","#525888","#162a50"],
  ["#407c90","#a9deee","#5384a3","#153b59"],
  ["#ac355b","#fca37e","#904074","#462c56"],
  ["#0b8377","#54c7ae","#177179","#0d454b"]
];
const swatches=[1,0,2,3,4,1,3,5,5,2,3,4,5,1,4,2];
function ground(d,k,high,low,wash){
  const r=random(k*19131+48);
  const cap=[0,176],dark=[0,176];
  let x=-19;
  while(x<233){
    const top=high+r()*17;
    const width=39+42*r();
    cap.push(x,top+36,x+width*.58,top,x+width,top+30);
    dark.push(x,top+36,x+width*.34,top+18,x+width*.53,top+24,x+width*.74,top+12,x+width,top+30);
    x+=width;
  }
  d.shape(low,...cap,218,175);d.shape(wash,...dark,224,182);
}
function sea(d,k,ink,sun){
  const r=random(23*k);
  d.box(-10,98,220,72,ink);
  for(let i=0;i<28;i++){
    const x=r()*199,y=101+r()*49,w=r()*24+5;
    d.line(i%4?mix(ink,sun,.48):paper,r()*1.62+.7,x,y,x+w,y);
  }
}
function tree(d,x,y,h,tone){
  d.at(x,y,h/32,0,()=>{
    d.box(-1,-7,2,7,tone);
    for(let i=0;i<3;i++){
      const a=10-i*1.6,b=-3-i*7.5;
      d.shape(tone,-a,b,0,b-14,a,b);
      d.shape(white,-a*.61,b-4,0,b-15,a*.61,b-4,1,b-6,-1,b-4,-3,b-6);
    }
  });
}
function house(d,x,y,s,tone){
  d.at(x,y,s,0,()=>{
    d.box(-12,-17,24,17,tone);
    d.shape(tone,-14,-17,0,-29,14,-17);
    d.box(6,-30,4,11,tone);d.box(5,-31,6,3,paper);
    d.line(paper,3.6,-15,-16,0,-29,15,-16);
    for(const i of [-1,1])d.box(i*6-2.5,-13,5,6,gold);
    d.box(-2,-7,4,7,white);
  });
}
function bridge(d,y,s,ink,color,arch=false){
  d.at(100,y,s,0,()=>{
    if(arch){
      for(let i=0;i<3;i++)d.line(i===0?paper:color,3.6,-78+i*6,0,[0,-105+i*12,78-i*6,0]);
      for(let i=-5;i<=5;i++)d.line(paper,1.6,i*12,0,i*12,-51+i*i*1.21);
    }else{
      for(const side of [-1,1]){
        d.box(side*51-3,-53,6,61,ink);
        d.box(side*51-2,-52,4,56,paper);
        d.box(side*51-3,-57,6,5,rose);
        d.line(paper,2,side*51,-49,[side*81,-11,side*136,-4]);
      }
      d.line(paper,2.4,-51,-49,[0,19,51,-49]);
      for(let n=-7;n<8;n++){
        const x=n*11;
        d.line(paper,1.3,x,0,x,Math.abs(x)<50?-15-.013*x*x:-45+(Math.abs(x)-50)*.97);
      }
    }
    d.box(-166,-1,332,5,ink);d.box(-166,-3,332,3,color);
    for(let i=-6;i<7;i++)d.ellipse(i*16,-4,1.8,1.8,gold);
    for(const x of [-76,76])d.box(x-4,4,8,16,ink);
  });
}
function windmill(d,x,y,h,rot,ink){
  d.at(x,y,h/70,0,()=>{
    d.shape(paper,-4,0,-1.7,-67,1.7,-67,4,0);
    d.box(-4,-21,8,3,ink);d.box(-4,-28,8,4,rose);
    for(let n=0;n<3;n++)d.at(0,-64,1,rot+n*TAU/3,()=>{
      d.shape(white,-2.3,-2,-.88,-34,1.436,-34,3.51,-9,1.04,-2);
      d.box(-1.08,-34,2.61,7,rose);
    });
    d.ellipse(0,-64,5,5,rose);d.ellipse(0,-64,2.48,2.48,white);
  });
}
function boat(d,x,y,s,ink){
  d.at(x,y,s,0,()=>{
    d.shape(ink,-24,-9,28,-9,19,0,-17,0);
    d.box(-18,-13,39,4,rose);d.box(-12,-26,19,13,white);
    d.box(-12,-26,19,3,ink);
    for(let i=-9;i<=2;i+=6)d.box(i,-21,4,5,ink);
    d.box(10,-33,2,21,white);d.shape(rose,12,-34,12,-23,24,-28);
    d.line(paper,2,-24,1,31,1);
  });
}
function train(d,x,y,s,ink){
  d.at(x,y,s,0,()=>{
    d.box(-88,3,177,5,ink);
    for(const i of [-1,0,1])d.at(i*43,0,1,0,()=>{
      for(const j of [-1,1])d.ellipse(12*j,0,4.4,4.4,ink);
      d.round(-20,-27,41,25,4,rose);d.box(-20,-10,41,4,paper);
      d.round(-21,-30,41,6,3,white);
      for(let n=0;n<4;n++)d.box(-16+9*n,-22,7,9,gold);
    });
    d.box(63,-11,3,6,gold);
  });
}
function city(d,k,light,ink){
  const r=random(k*402);
  for(let i=0;i<14;i++){
    const x=i*15-2,h=r()*54+14;
    d.box(x,104-h,14,h,i%3===0?light:ink);
    d.box(x,104-h,14,2,white);
    for(let j=0;j<h*.102-1;j++){
      if(r()>.47)d.box(x+2,110-h+j*9,4,4,gold);
      if(r()>.37)d.box(x+8,110-h+j*9,3,4,paper);
    }
  }
  d.shape(ink,89,105,97,37,103,37,111,105);
  d.box(98,7,4,51,ink);d.ellipse(100,9,3,3,rose);
  d.round(86,32,28,18,6,ink);d.box(87,34,26,5,rose);d.box(90,41,20,4,gold);
}

function greenhouse(d,ink){
  d.box(43,82,114,48,ink);
  d.round(43,44,114,64,31,"#65bcad",paper,4);
  d.box(45,79,110,46,"#2b786f");
  d.line(paper,4,46,79,154,79);
  for(let i=1;i<6;i++){
    const x=44+18.72*i;
    d.line(white,2,x,122,x,79,[x,51,96+i,44]);
    d.box(x-6,111,12,10,rose);
    d.ellipse(x,99,6,13,ink,-.26);
    d.ellipse(x+3,95,5,6,gold);
  }
  d.box(90,82,20,43,ink);d.box(94,86,12,35,gold);
  d.line(white,3,100,62,100,34);
  for(const s of [-1,1])d.ellipse(100+s*10,39+s*3,6,14,paper,s);
}
function scene(d,k){
  const [main,tint,far,ink]=inks[swatches[k-1]];
  const r=random(k*914);
  d.box(0,0,200,156,d.linear(0,0,0,155,main,tint));
  const sun=k%2?45:152;
  d.ellipse(sun,38,19,19,k%2?paper:gold);
  if([3,9,10,15,16].includes(k))d.ellipse(sun+9,32,17,17,mix(main,tint,.18));
  for(let i=0;i<21;i++){
    const x=r()*196,y=r()*64;
    if(Math.hypot(x-sun,y-38)>23)d.ellipse(x,y,1.08,1.05,white);
  }
  ground(d,k,53,paper,far);
  if(k===1||k===15){
    city(d,k,far,ink);sea(d,k,ink,tint);
    if(k===1)train(d,124,114,.86,ink);else bridge(d,104,.986,ink,rose);
  }else if(k===2||k===10){
    sea(d,k,ink,tint);bridge(d,87,1.13,ink,rose,k===10);
    if(k===2)boat(d,112,131,.68,blue);
  }else if(k===3){
    sea(d,k,blue,tint);
    d.shape(ink,0,87,47,82,99,95,129,123,0,155);
    d.shape(white,0,83,47,77,99,91,111,106,63,94,0,105);
    d.shape(paper,61,92,68,26,84,26,91,94);
    d.box(64,62,24,13,rose);d.box(59,37,34,6,ink);
    d.box(65,18,23,21,ink);d.box(68,23,17,14,gold);
    d.shape(rose,60,22,76,9,93,22);d.shape("#ffe890ad",84,28,206,11,206,60,84,33);
    d.box(72,79,8,13,blue);boat(d,158,127,.67,ink);
  }else if(k===4||k===8){
    if(k===8)sea(d,k,far,tint);
    d.shape(ink,0,93,[60,72,204,136],206,157,-1,160);
    d.shape(white,0,86,[68,69,201,132],204,142,[47,81,0,98]);
    windmill(d,58,103,.917*74,-.637,ink);windmill(d,123,114,61,.644,ink);
    if(k===4)house(d,156,129,.991,rose);
    else boat(d,173,121,.51,blue);
  }else if(k===5||k===11){
    if(k===5)sea(d,k,far,tint);
    for(let i=0;i<7;i++)tree(d,i*35,109,31+r()*41,ink);
    d.shape(white,0,102,209,102,209,129,0,135);
    train(d,k===11?112:82,104,1.1,ink);
    if(k===5)house(d,154,101,.89,rose);
  }else if(k===6){
    sea(d,k,ink,tint);d.line(blue,3,-4,14,209,76);
    for(const [x,y] of [[48,30],[135,55]]){
      d.box(x-2,y,4,18,ink);d.round(x-21,y+13,42,25,6,rose);
      d.box(x-18,y+15,36,14,white);d.box(x-2,y+15,4,15,ink);
    }
    boat(d,96,135,.71,blue);
  }else if(k===7){
    sea(d,k,ink,tint);
    d.shape(ink,0,113,12,71,43,57,61,21,75,31,84,53,101,63,139,101,150,108);
    d.shape(paper,10,76,40,52,61,21,75,31,85,53,59,39,45,62);
    house(d,53,109,.91,rose);house(d,84,105,.711,rose);boat(d,156,127,.92,ink);
  }else if(k===9){
    d.shape(paper,0,128,202,106,201,167,0,162);
    for(const x of [12,38,139,182])tree(d,x,119,58+r()*29,ink);
    d.round(72,42,56,75,14,ink);
    d.ellipse(100,42,14,23,main,0,ink,6);
    d.box(78,56,44,51,gold);d.box(96,54,6,50,ink);
    d.shape(rose,67,55,100,32,133,55);d.box(64,114,72,9,ink);
    d.glow(102,79,67,"#ffd771bf");
  }else if(k===12){
    d.shape(white,0,114,201,87,202,166,0,162);
    for(const [x,y,z] of [[66,57,1.05],[138,71,.711],[129,31,.66]])d.at(x,y,z,0,()=>{
      d.shape(ink,-39,-26,-14,-22,1,0,-22,-6);
      d.shape(white,-43,-29,-21,-8,4,1,12,-16,37,-26,23,-4,10,6,-3,7);
      d.line(white,3.3,2,5,33,10);d.ellipse(33,10,3.5,2.6,rose);
      d.line(ink,1.6,35,11,43,14);
    });
  }else if(k===13){
    d.shape(ink,0,85,[75,61,202,79],205,169,0,164);
    for(const [x,y] of [[28,107],[98,83],[170,123],[161,58],[53,43]]){
      d.ellipse(x,y,24,22,"#fc8a2f");d.ellipse(x-10,y-8,4,4,gold);
      d.ellipse(x-8,y-23,17,6,"#7ac975",.41);d.ellipse(x+8,y-21,11,6,paper,-.45);
    }
  }else if(k===14){
    sea(d,k,ink,tint);bridge(d,94,.917,ink,copperColor,true);
    d.shape(paper,0,103,72,121,111,161,0,161);
    d.ellipse(46,107,24,25,white);d.ellipse(46,71,18,18,white);
    for(const s of [-1,1])d.ellipse(46+s*7,68,2,2,blue);
    d.shape(gold,44,71,43,78,59,74);d.box(25,83,42,8,rose);d.box(51,83,10,24,rose);
    d.box(25,51,42,9,tealColor);d.box(32,34,28,21,tealColor);
  }else{
    for(const x of [11,36,177,197])tree(d,x,131,61+r()*42,ink);
    greenhouse(d,ink);d.shape(white,0,134,[97,111,202,130],206,162,-8,163);
  }
}
const copperColor="#ffb468",tealColor="#257577";
export function stamp(d,k,x,y,w,h,day,unlocked=true){
  const c=d.c;
  c.save();c.translate(x,y);c.scale(w/240,h/211);
  const color=unlocked?paper:"#7790a1",tint=inks[swatches[k-1]][3];
  d.round(6,6,228,199,3,color);
  for(let j=0;j<16;j++){
    for(const py of [6,205])d.ellipse(15+j*14,py,4.6,4.6,color);
  }
  for(let j=0;j<14;j++)for(const px of [6,234])d.ellipse(px,15+j*14,4.6,4.6,color);
  c.save();c.translate(17,16);c.scale(1.03,.944);c.beginPath();c.rect(0,0,200,156);c.clip();
  scene(d,k);
  if(!unlocked)d.box(0,0,201,157,"#0d243dd3");
  c.restore();
  c.fillStyle=unlocked?tint:blue;c.textBaseline="middle";
  c.font="800 23px Frost,sans-serif";c.textAlign="left";
  c.fillText("NO. "+String(k).padStart(2,"0"),18,185);
  c.textAlign="right";c.fillText(day,222,185);
  c.restore();
}
export function prints(){
  for(const canvas of document.querySelectorAll("#ht-page canvas[data-ht-stamp]")){
    const {htStamp,day}=canvas.dataset;
    stamp(draw(canvas.getContext("2d")),+htStamp,0,0,canvas.width,canvas.height,day,!!day);
  }
}
