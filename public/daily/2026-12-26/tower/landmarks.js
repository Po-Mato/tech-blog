// Miniature, illustrated bases. The city marks are game scenery.
import {TAU} from "../paint.js";
import {symbolFor} from "./symbols.js";
import {detail} from "./details.js";

const white="#fffdf2",blue="#3863a9",ice="#d3f5ff",navy="#16345d",deep="#18315a";
const orange="#ff613b",ruby="#b33134",lemon="#ffe06a",mint="#66ecd3";
function pine(d,x,y,s){
  d.at(x,y,s,0,()=>{
    d.ellipse(3,1,5,1.6,"#112f5a52");
    d.line(navy,2.2,0,-3,0,1);
    d.shape("#168176",0,-19,-7,-3,0,-1,7,-3);
    d.shape("#0f5364",0,-19,0,-1,7,-3);
    d.shape(white,0,-19,-6,-8,-1,-10,2,-8,3,-10,5,-8);
    d.shape("#83c8e8",0,-19,0,-9,2,-8,3,-10,5,-8);
  });
}
function peak(d,x,y,w,h){
  d.at(x,y,1,0,()=>{
    d.shape("#597fc0",-w,0,-.22*w,-h*.95,0,-h,.32*w,-h*.78,w,0);
    d.shape("#325e9b",0,-h,.32*w,-h*.78,w,0,.33*w,-h*.12,.19*w,-h*.29,2,0);
    d.shape("#77b2d8",-w,0,-.22*w,-h*.95,0,-h,-.31*w,-h*.33);
    d.shape("#b5e4f6",-w,0,-.22*w,-h*.95,0,-h,.1*w,-h*.68,-.25*w,-h*.56,-.36*w,-h*.63);
    d.shape(white,-.74*w,-h*.31,-.22*w,-h*.95,0,-h,.32*w,-h*.78,.52*w,-h*.53,.19*w,-h*.65,.08*w,-h*.53,-.06*w,-h*.56,-.3*w,-h*.4,-.36*w,-h*.58);
    d.shape("#a4c5e5",0,-h,.32*w,-h*.78,.52*w,-h*.53,.19*w,-h*.65,.08*w,-h*.53);
  });
}
function cabin(d,x,y,s,color=orange){
  d.at(x,y,s,0,()=>{
    d.shape("#2844755c",-12,0,3,3,20,2,8,-3);
    d.shape("#ffe5ad",-11,0,-11,-9,-6,-17,0,-10,0,2);
    d.shape("#bd6560",0,2,0,-10,11,-12,11,0);
    d.box(4,-19,3,8,deep);
    d.shape(color,-13,-9,-6,-18,6,-19,14,-11,0,-8,-6,-15);
    d.line(white,2,-12,-9,-6,-18,6,-19,13,-11);
    d.line("#edfaff",1.8,0,-8,14,-11);
    d.box(-8,-6,4,7,navy);
    d.box(3,-6,5,4,lemon);d.line(ruby,.9,5.5,-7,5.5,-1);
  });
}
function office(d,x,y,w,h,shade,night){
  d.at(x,y,1,0,()=>{
    d.shape("#21457266",-w*.5,0,w*.6,2,w*1.55,0,w*.1,-4);
    d.shape(shade,-w/2,-h,-w/2,0,w*.16,2,w*.16,-h+2);
    d.shape(blue,w*.16,-h+2,w*.5,-h+1,w*.5,1,w*.16,2);
    d.shape(white,-w/2,-h,-.1*w,-h-1,w*.5,-h+1,w*.16,-h+2);
    for(let k=4;k<h-1;k+=4){
      d.line(night&&((x+k)%3)?lemon:"#30588b",1.2,-w*.36,-h+k,.04*w,-h+k+1);
      d.line(night&&k%3?orange:"#679ed2",1,w*.25,-h+k,w*.39,-h+k-.3);
    }
  });
}
function mast(d,x,y,scale){
  d.at(x,y,scale,0,()=>{
    d.ellipse(0,0,8,2,blue);
    d.shape(white,-4,0,-2,-32,2,-32,4,0);
    d.shape("#759aca",0,0,0,-32,2,-32,4,0);
    d.line(white,1.8,0,-31,0,-53);
    d.line(orange,1.8,0,-53,0,-48);
    d.line(orange,2,0,-46,0,-42);
    d.ellipse(0,-54,2,2,lemon);
    d.glow(0,-54,8,"#ffd85c9c");
    d.shape(orange,-7,-36,-6,-29,-3,-26,4,-26,6,-29,7,-36);
    d.box(-6,-34,12,4,deep);
    for(let i=-4;i<=5;i+=3)d.box(i,-34,1,3,lemon);
    d.ellipse(0,-36,7,1.55,white);
    d.ellipse(0,-28,6,.8,lemon);
  });
}
function city(d,id,night){
  const capital=id===108;
  office(d,-18,0,10,capital?20:29,ice,night);
  office(d,-9,-1,12,capital?16:39,"#90d3ed",night);
  office(d,17,0,10,capital?23:30,"#c4eef1",night);
  if(capital){
    d.shape("#1d747d",-21,1,[-1,-29,22,1]);
    mast(d,0,-8,.81);
  }else{
    office(d,4,1,12,26,white,night);
    d.line(deep,1,-9,-38,-9,-45);
    d.ellipse(-9,-45,1.55,1.55,lemon);
  }
  office(d,-8,5,10,11,white,night);
  office(d,9,4,10,16,"#85ccdf",night);
  pine(d,-23,3,.55);pine(d,22,3,.72);
  d.line("#f6faff",1.5,-16,6,-7,8,15,6);
}
function lighthouse(d,x,y,s,night){
  d.at(x,y,s,0,()=>{
    d.ellipse(3,0,14,3,"#1239638c");
    d.shape(white,-8,0,-4,-35,4,-35,8,0);
    d.shape("#a4c7df",2,0,0,-35,4,-35,8,0);
    for(const h of [7,22]){
      const a=8-h*.11,b=a-.8;
      d.shape(orange,-a,-h,-b,-h-7,b,-h-7,a,-h);
      d.shape(ruby,a*.33,-h,b*.3,-h-7,b,-h-7,a,-h);
    }
    d.box(-7,-37,14,4,deep);
    d.box(-5,-43,10,7,lemon);
    d.line(deep,1.2,0,-43,0,-36);
    d.line(deep,1.2,-5,-43,-5,-36);
    d.line(deep,1.2,5,-43,5,-36);
    d.shape(orange,-8,-43,0,-49,8,-43);
    d.line(deep,1,0,-48,0,-52);
    if(night){
      d.shape(d.linear(-39,-40,0,-40,"#fff88300","#fff883ac"),-4,-42,-40,-51,-40,-36,-4,-37);
      d.glow(0,-40,15,"#ffde7599");
    }
    d.round(-3,-6,5,7,2,navy);
  });
}
function boat(d,x,y){
  d.at(x,y,.84,.04,()=>{
    d.shape(white,-10,-2,[0,3,11,0],[0,5,-10,0]);
    d.shape(orange,-10,-4,10,-4,6,0,-7,0);
    d.line(deep,1.3,-10,-4,10,-4);
    d.shape(ice,-4,-5,-4,-10,3,-10,5,-5);
    d.box(-3,-9,4,2,blue);
    d.line(navy,1,0,-9,0,-14);
    d.shape(lemon,0,-14,0,-11,6,-13);
  });
}
function harbor(d,id,night){
  office(d,-20,-4,8,19,"#8ac9e4",night);
  office(d,-13,-4,7,25,ice,night);
  office(d,17,-4,10,14,white,night);
  d.shape("#1c87b6",-30,0,-10,-3,27,-3,31,2,12,8,-14,8);
  for(const x of [-11,14]){
    d.line(ruby,3.5,x,-31,x,2);d.line(white,.9,x-1,-31,x-1,2);
    d.line(orange,2,x+3,-31,x+3,1);
    for(const y of [-28,-20,-14])d.line(orange,1.5,x,y,x+3,y);
  }
  d.line(white,1.35,-32,-7,[-16,-16,-11,-31],[0,6,14,-31],[21,-18,31,-8]);
  d.line(navy,3,-33,-8,32,-8);d.line(orange,1.6,-33,-9,32,-9);
  for(let x=-8;x<14;x+=4)d.line(white,.8,x,-10,x,-13-(x-2)**2/10);
  boat(d,1,5);
  if(id===159)pine(d,-25,3,.61);
}
function mill(d,x,y,s,a){
  d.at(x,y,s,0,()=>{
    d.ellipse(0,0,5,1.4,blue);
    d.shape(white,-2.4,0,-1,-24,1,-24,2.4,0);
    d.shape("#7fa4c5",1,0,0,-24,1,-24,2.4,0);
    for(let i=0;i<3;i++)d.at(0,-24,1,a+i*TAU/3,()=>{
      d.shape(white,0,0,-1.9,-7,1,-18,2,-7);
      d.line(orange,1.4,1,-17,.5,-14);
    });
    d.ellipse(0,-24,2.1,2.1,orange,0,white,.8);
  });
}
function hill(d,id){
  peak(d,-8,-4,25,id===216?44:38);
  peak(d,12,-3,20,29);
  if(id===100||id===211){
    mill(d,14,1,1.07,-.38);
    mill(d,-2,4,.56,.42);
    cabin(d,-15,3,.65);
  }else{
    cabin(d,9,3,.82);
    pine(d,-12,3,1);pine(d,-18,4,.65);
  }
  pine(d,25,1,.67);pine(d,-25,1,.65);
}
function island(d,id,night,kind){
  d.line(white,1.3,-29,-4,-19,-3);d.line(ice,1.2,8,5,21,5);
  d.ellipse(-7,-1,20,5.5,"#479a80",0,"#8aedd2",1.4);
  if(kind==="islet"){
    peak(d,-5,-2,23,id===115?31:39);
    pine(d,-14,0,.72);pine(d,1,2,.95);
    cabin(d,-4,2,.52);
    lighthouse(d,11,-1,.5,night);
  }else{
    lighthouse(d,-7,-1,.89,night);
    cabin(d,4,1,.57);
    if(kind==="windSea")mill(d,13,-1,.69,.3);
    else pine(d,-16,0,.83);
  }
  boat(d,19,4);
}
function village(d,id){
  peak(d,id%2?-8:5,-3,22,31);
  pine(d,-21,-3,1.2);pine(d,-12,-4,.95);pine(d,12,-4,1.27);
  cabin(d,6,2,.86);
  cabin(d,-9,3,.72,id%2?blue:orange);
  pine(d,21,4,1.12);pine(d,14,5,.7);pine(d,-25,3,.72);
  if(id%3===0)mast(d,-18,-1,.38);
}
export function place(d,p,frame,current,selected,visited,night){
  const id=p.id,kind=symbolFor(id),port=["islet","coast","windSea","sail","bridge","pier","jetty"].includes(kind);
  const focus=current||selected;
  const edge=current?lemon:selected?white:visited?mint:"#cfeaff";
  const s=Math.min(frame.dy/102,frame.dx/93);
  d.at(p.x,p.t,s,0,()=>{
    d.ellipse(4,9,39,12,"#0a23485c");
    if(focus)d.glow(0,-5,54,current?"#ffde6380":"#ceffff8c");
    d.ellipse(0,4,37,13,deep,0,"#063a6880",1.5);
    d.ellipse(0,2,36,12,current?"#ff932e":selected?"#58cde6":"#5584aa");
    d.ellipse(0,-1,37,12.5,port?"#239ac0":ice,0,edge,focus?2.5:1.3);
    d.ellipse(0,-2,32,9,port?"#33b7c7":"#83c9ce");
    if(kind==="peak"||kind==="wind")hill(d,kind==="wind"?100:id);
    else if(kind==="bridge")harbor(d,id,night);
    else if(kind==="Seoul"||kind==="city")city(d,id,night);
    else if(["islet","coast","windSea"].includes(kind))island(d,id,night,kind);
    else if(kind==="town")village(d,id);
    else detail(kind,d,id,night,{pine,cabin,boat,peak});
    if(visited&&!current){
      d.ellipse(24,-19,8.5,8.5,navy,0,mint,1.6);
      d.line(mint,2.3,20,-19,23,-16,28,-22);
    }
  });
}
