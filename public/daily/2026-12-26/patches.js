import {draw,TAU} from "./paint.js";

// Small stitched roundels. The same artwork is used on the flight log, map
// and printable card. Geometry is in 128-unit local coordinates.
const cream="#fff4cc",white="#fffdf0",navy="#0a2746",gold="#ffca47",red="#fb5332";
const colors=[
  ["#418dd3","#b4f4eb","#2e6f9d","#0f4463","#4191be"],
  ["#1477bd","#fec586","#655296","#333e80","#ff9563"],
  ["#27549e","#81f6fd","#2463af","#193679","#59c5fc"],
  ["#602b77","#f0869e","#973961","#682564","#ff7b6e"],
  ["#0c518d","#8bd4ef","#277b9f","#155572","#86d6e4"],
  ["#ce4b56","#ffd979","#246082","#204166","#ff9846"],
  ["#219da3","#eeeab2","#159781","#075664","#47d89a"]
];
const disc=(d,x,y,r,color)=>d.ellipse(x,y,r,r,color);
function star(d,x,y,r,color){
  d.at(x,y,r/10,0,()=>d.shape(color,0,-10,2,-3,10,0,2,3,0,10,-2,3,-10,0,-2,-3));
}
function wing(d,x,y,size,angle){
  d.at(x,y,size,angle,()=>{
    const outline=[-3,-24,[-.5,-36,3,-28,4,-23],6,-8,32,4,33,9,5,5,3,21,14,27,14,30,0,29,-14,30,-14,27,-3,21,-5,5,-33,9,-32,4,-6,-8];
    d.path(outline,cream,navy,2.1,true);
    d.shape(red,-4,-6,-3,-25,[0,-34,3,-27,3,-25],4,-6,0,24);
    d.shape(red,22,0,29,3,29,8,22,7,-22,7,-29,8,-29,3,-22,0,-22,6,22,6);
    d.ellipse(0,-13,3.4,5.3,navy);
    d.line(gold,2,0,6,0,27);
  });
}
function tree(d,x,y,s,color){
  d.at(x,y,s,0,()=>{
    d.box(-1.2,-14,2.4,15,color);
    d.shape(color,-9,-4,-4,-11,-7,-11,-3,-18,-5,-18,0,-28,5,-18,3,-18,7,-11,4,-11,9,-4);
  });
}
function waves(d,y,bg,high){
  d.box(2,y,124,47,bg);
  for(let i=0;i<5;i++){
    const top=y+i*8+4;
    d.line(high,2,4,top,...Array.from({length:7},(_,n)=>[14+n*20,top+(n%2?4:-4),24+n*20,top]));
  }
}
function scene(d,n){
  const [sky,horizon,land,deep]=colors[n];
  d.box(0,0,128,128,d.linear(18,18,18,89,sky,horizon));
  disc(d,n===5?42:88,n===6?56:50,n===1?25:17,gold);
  if(n===0||n===1){
    d.shape(land,0,82,24,75,42,81,71,68,82,78,110,67,128,80,128,128,0,128);
    for(const [i,h] of [86,74,90,81,65,78,85,89,91,78,80,67,85].entries()){
      const x=6+i*9;
      d.box(x,h,8,50,deep);
      d.box(x+1,h+3,2,4,gold);
      if(h<75)d.line(deep,2,x+3,h-7,x+3,h+2);
    }
    d.line(cream,2,19,67,37,58);d.line(cream,2,11,61,31,52);
    wing(d,60,58,1.15,.97);
  }
  if(n===2){
    d.shape(land,0,82,35,48,83,85,104,57,128,89,128,128,0,128);
    d.shape(white,15,81,59,26,111,90);
    d.shape(deep,59,26,63,53,79,75,72,71,102,104,122,94,130,128,0,128,0,82,46,54,39,68,56,49);
    d.shape(land,59,26,111,90,85,74,81,63,77,67);
    tree(d,35,104,1.25,navy);tree(d,93,103,.92,navy);
    star(d,37,35,6,cream);
  }
  if(n===3){
    for(let i=0;i<3;i++){
      const k=i*12;
      d.line(i===2?white:cream,3,12,41+k,33,39+k,[65,38+k,80,72+k,121,80+k]);
    }
    d.shape(deep,0,92,22,82,35,88,57,78,92,91,118,77,128,92,128,128,0,128);
    d.shape(navy,24,60,45,47,59,53,80,35,107,50,94,49,79,55,67,69,56,67,43,56);
    d.shape(white,24,58,46,43,60,49,79,30,107,47,81,40,69,57,62,56,57,61,46,50);
    d.shape(gold,52,65,63,63,60,77,70,77,49,100,54,83,46,83);
  }
  if(n===4){
    d.shape(deep,0,88,[30,68,62,86,128,61],128,128,0,128);
    tree(d,95,87,1.65,navy);tree(d,33,101,1.5,navy);
    d.shape(white,0,78,[37,80,48,94,128,92],128,128,0,128);
    d.shape("#b3e4ee",0,103,[45,78,75,93,128,72],128,128,0,128);
    for(let k=0;k<6;k++)d.at(58,50,1,k*TAU/6,()=>{
      d.line(white,3,0,0,0,-27);d.line(white,3,-6,-21,0,-14,6,-21);
    });
    star(d,35,32,4,white);star(d,86,57,4,white);
  }
  if(n===5){
    d.shape(cream,62,49,116,32,116,51);
    d.shape(white,58,49,70,49,77,89,51,89);
    d.shape(red,56,62,72,57,74,68,54,73);
    d.round(54,39,20,12,2,navy);
    d.box(59,40,10,8,gold);
    d.shape(red,51,39,64,29,77,39);d.line(navy,2.5,52,52,76,52);
    d.shape(deep,12,96,42,80,54,85,83,78,104,94);
    waves(d,89,land,"#86efea");
    d.line(deep,2,31,57,36,59,42,54);
  }
  if(n===6){
    d.shape(land,0,82,36,65,58,50,72,51,95,66,128,70,128,128,0,128);
    d.shape(white,44,60,58,50,72,51,85,61,73,57,68,60,62,56,56,61,52,57);
    d.shape(deep,0,64,[36,81,85,63,128,74],128,128,0,128);
    waves(d,83,"#0b7194","#a7fdde");
    disc(d,43,81,14,navy);disc(d,43,81,12,"#ff9225");
    d.shape("#9ddd55",44,69,[41,59,33,56,27,59],[29,65,33,71,44,69]);
    d.line(cream,2,35,81,[35,76,38,75]);
    star(d,41,42,6,white);
  }
}
export function patch(c,n,x,y,size,earned=false){
  const d=draw(c);
  d.at(x,y,size/128,0,()=>{
    c.translate(-64,-64);
    const edge=earned?gold:colors[n][4];
    disc(d,64,64,63,navy);disc(d,64,64,61,edge);disc(d,64,64,57,navy);
    c.save();c.beginPath();c.arc(64,64,48,0,TAU);c.clip();
    scene(d,n);
    c.restore();
    d.ellipse(64,64,48,48,"transparent",0,cream,2);
    c.setLineDash([1.1,5.3]);
    d.ellipse(64,64,53,53,"transparent",0,edge,1.6);
    c.setLineDash([]);
    for(const a of [0,Math.PI])d.at(64,64,1,a,()=>star(d,53,0,5.7,cream));
    if(earned){
      disc(d,103,101,20,navy);disc(d,103,101,17,gold);
      d.line(navy,5,94,101,101,108,112,94);
    }
  });
}
