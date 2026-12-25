import {pastry,random} from "./pastry.js";
import {title,rank,HEIGHT} from "./model.js";

export async function receipt(state){
  await Promise.allSettled(["150px Bagel","55px Jua","800 39px Berry"].map(style=>document.fonts.load(style,"딸기 25층")));
  const canvas=document.createElement("canvas");
  canvas.width=1080;canvas.height=1440;
  const c=canvas.getContext("2d"),art=pastry(c);
  const g=c.createLinearGradient(0,0,0,1300);
  g.addColorStop(0,"#a6e0e7");g.addColorStop(.8,"#fff8d6");g.addColorStop(1,"#fff4d5");
  c.fillStyle=g;c.fillRect(0,0,1080,1440);
  const rand=random(20261225);
  c.fillStyle="#ffffeff0";
  for(let i=0;i<200;i++){
    c.beginPath();c.arc(1080*rand(),rand()*1200,1+4*rand(),0,Math.PI*2);c.fill();
  }
  const ink="#58263b";
  function banner(x,y,w,h,fill,stroke,r){
    c.beginPath();c.roundRect(x,y,w,h,r);
    c.fillStyle=fill;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=5;c.stroke()}
  }
  function text(value,y,font,color,stroke=0,max=924){
    c.font=font;c.fillStyle=color;
    if(stroke){c.strokeStyle="#fffbea";c.lineWidth=stroke;c.strokeText(value,540,y,max)}
    c.fillText(value,540,y,max);
  }
  for(let x=0;x<1080;x+=90){
    const color=x%180?"#fff2c8":"#f44b60";
    banner(x,-30,90,87,color,ink,[0,0,45,45]);
  }
  c.textAlign="center";c.textBaseline="middle";
  text(title,132,"58px Jua, sans-serif",ink);
  text(state.count.toLocaleString("ko-KR")+"층",248,"156px Bagel, sans-serif","#d91e45",24);
  banner(290,342,500,70,"#fff8de",ink,45);
  text(rank(state.count),381,"42px Jua, sans-serif",ink,0,463);
  banner(0,1120,1080,332,"#ffe9d5",null,0);
  c.fillStyle="#ff617440";
  for(let i=0;i<1080;i+=116){c.fillRect(i,1120,58,320);if(i<=320)c.fillRect(0,1120+i,1080,58)}
  c.fillStyle=ink;c.fillRect(0,1115,1080,5);
  for(const [x,y,r] of [[189,289,33],[881,269,28],[141,731,41],[936,657,28],[201,975,15],[837,522,16]])art.sprinkle(x,y,r);
  // Recreate the actual shelf offsets. Keep the latest 25 floors legible for long runs.
  const stack=state.stack,n=stack.length;
  const left=Math.min(...stack.map(layer=>layer.x-layer.w/2));
  const right=Math.max(...stack.map(layer=>layer.x+layer.w/2));
  const sx=Math.min(2.43,725/(right-left),2.64-(Math.min(25,n)*.042));
  const stride=Math.min(sx*HEIGHT,562/n);
  const y=1118-Math.max(0,498-n*stride)*.43;
  c.save();c.translate(540,y);c.scale(Math.min(2.18,sx),1.35);art.podium();c.restore();
  const center=(right+left)/2;
  let x=0;
  for(const [i,layer] of stack.entries()){
    c.save();x=540+sx*(layer.x-center);c.translate(x,y-(i+1)*stride);
    const sy=stride/HEIGHT;
    const factor=Math.min(sx,sy*1.48);
    c.scale(factor,sy);art.slice(layer.w*sx/factor,layer.flavor);c.restore();
  }
  c.save();c.translate(x,y-n*stride);
  const size=Math.min(2.28,Math.max(1.35,(y-n*stride-424)/77));
  c.scale(size,size);art.topper(state.w);c.restore();
  if(state.count>25){
    c.save();c.translate(-390,-32);text("맨 위 25층",1085,"700 26px Berry",ink,7,181);c.restore();
  }
  banner(78,1254,924,86,"#fffae9",ink,52);
  text("딱 맞춘 층 "+state.perfect+"개    ·    최장 연속 "+state.bestCombo+"번",1302,"42px Jua, sans-serif",ink,0,851);
  text("2026. 12. 25     •     대전     •     일일 프로젝트",1392,"750 31px Berry, sans-serif",ink,6);
  return new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
}
