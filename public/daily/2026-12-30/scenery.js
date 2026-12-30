// Painted once per palette. The distant skyline and near bridge move at different depths.
export const THEMES=[
 {sky:["#161741","#d44667","#ffad52","#ffe29d"],sun:"#ffef9e",cloud:"#ed725d",far:"#854265",mount:"#523260",near:"#191839",face:"#39264c",lit:"#fe895c",neon:"#7feaea",gold:"#ffbc53",water:"#2e3361",road:"#35344b",alt:"#38384f",edge:"#ef503d",line:"#ffdb95",post:"#201631",light:"#fff5ac",beam:"#ff955c88"},
 {sky:["#080f35","#293f8e","#8e74cd","#f5acac"],sun:"#fff9e0",cloud:"#765aad",far:"#484282",mount:"#302e68",near:"#111534",face:"#242651",lit:"#906dff",neon:"#65fcf2",gold:"#ffbb62",water:"#20285c",road:"#292e49",alt:"#2e324f",edge:"#32c9d5",line:"#98e6fb",post:"#0b1032",light:"#7afefa",beam:"#62eeff77"}
];
const off=(w,h)=>{
 const c=document.createElement("canvas");c.width=w;c.height=h;
 return c.getContext("2d");
};
export function scene(which) {
 const p=THEMES[which],w=1100,mid=222;
 let seed=301226;
 const rng=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
 const far=off(w,mid),near=off(w,mid),sky=off(800,mid);
 function box(c,g,x,y,b,h){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(b),Math.round(h))}
 const gradient=sky.createLinearGradient(0,0,0,mid);
 [0,.4,.7,1].forEach((v,i)=>gradient.addColorStop(v,p.sky[i]));
 box(gradient,sky,0,0,800,mid);
 for(let i=0;i<170;i++)box(rng()>.9?"#fff8b7":"#f5e7ff88",sky,rng()*800,rng()*88,1,1);
 const sx=which?309:491;
 for(let y=-51;y<=51;y++){
   if(which===0&&y>1&&(y+2)%9<Math.floor(y/10)+1)continue;
   const dx=Math.sqrt(51*51-y*y);
   box(p.sun,sky,sx-dx,(which?84:110)+y,dx*2,1);
 }
 for(let k=0;k<40;k++){
   const x=rng()*w,y=37+rng()*104;
   far.globalAlpha=.52;
   for(let j=0;j<6;j++)box(p.cloud,far,x+rng()*76,y+rng()*6,6+60*rng(),1+rng()*4);
 }
 far.globalAlpha=1;
 for(let layer=0;layer<2;layer++){
   for(let x=0;x<w;x+=2){
     const y=157+layer*18+9*Math.sin(x*.029)+4*Math.sin(x*.09+layer*3)+11*Math.cos(x*.01)+4*rng();
     box(layer?p.mount:p.far,far,x,y,2,mid-y);
   }
 }
 // hill-top communications tower
 for(const x of [238,850]){
   box(p.near,far,x,89,3,73);box(p.near,far,x-5,96,14,9);
   box(p.gold,far,x-5,98,14,2);box(p.near,far,x+1,75,1,17);box("#ffe59d",far,x,76,3,2);
 }
 for(let x=0;x<w;){
   const width=6+Math.floor(rng()*18),h=25+rng()*35;
   box(p.far,near,x,mid-h-8,width,h+8);x+=width+2;
 }
 function tower(x,width,h,special=0){
   const y=mid-h;
   box(p.near,near,x,y,width,h);box(p.face,near,x+width-5,y,5,h);
   box(p.near,near,x+3,y-3,width-7,4);
   if(special===1){
     box(p.gold,near,x+2,y+5,width-8,h-6);
     for(let k=0;k<h-5;k+=4)box("#c9683f",near,x+3,y+k+5,width-9,1);
     box(p.lit,near,x+width-5,y,4,h);
     for(let k=0;k<5;k++)box(p.near,near,x+width-k*3-3,y-2,3,(6-k)*3);
     return;
   }
   if(special===2){
     for(let k=0;k<=width;k+=width)box("#fa465a",near,x+k,y-8,2,h+8);
     for(let j=0;j<4;j++)for(let k=0;k<width;k+=2) {
       box("#fa5960",near,x+k,y+j*width+k,2,2);
       box("#fa5960",near,x+k,y+(j+1)*width-k,2,2);
     }
     box(p.lit,near,x,y-5,width,2);return;
   }
   if(width>12&&rng()>.45)box(p.lit,near,x+1,y+1,width-3,2);
   for(let j=5;j<h-3;j+=5)for(let i=2;i<width-3;i+=4) if(rng()>.62)box(rng()>.35?p.gold:p.neon,near,x+i,y+j,2,1);
 }
 for(let x=0;x<w;){
   const dx=Math.abs(x-w/2);
   const width=10+Math.floor(rng()*22),h=22+Math.floor(rng()*Math.min(dx*.45,62));
   tower(x,width,h);x+=width+Math.floor(rng()*6);
 }
 tower(655,30,139,1);tower(380,28,115,2);tower(415,27,92,2);
 tower(767,28,107,2);tower(803,27,89,2);tower(280,29,100,1);
 for(let x=0;x<w;x+=8)box(x%3?p.gold:p.neon,near,x,mid-3,5,2);
 return (g,W,H,baseline,heading,s)=>{
   const scale=Math.min(Math.max(baseline/mid,W/940),1.34*baseline/mid);
   const right=(W-800*scale)/2;
   g.fillStyle=p.sky[0];g.fillRect(0,0,W,baseline);
   g.drawImage(sky.canvas,right,baseline-mid*scale,800*scale,mid*scale);
   if(right>0){
     g.drawImage(sky.canvas,0,0,1,mid,0,baseline-mid*scale,Math.ceil(right),mid*scale);
     g.drawImage(sky.canvas,799,0,1,mid,W-right-1,baseline-mid*scale,right+1,mid*scale);
   }
   for(const [a,move] of [[far,.25],[near,1]]){
      const x=Math.round((W-w*scale)/2-heading*move*scale);
      g.drawImage(a.canvas,x,baseline-mid*scale,w*scale,mid*scale);
      if(x>0)g.drawImage(a.canvas,x-w*scale+1,baseline-mid*scale,w*scale,mid*scale);
      if(x+w*scale<W)g.drawImage(a.canvas,x+w*scale-1,baseline-mid*scale,w*scale,mid*scale);
   }
   g.fillStyle=p.water;g.fillRect(0,baseline,W,H-baseline);
   const dh=H-baseline;
   for(let i=0;i<130;i++){
     const t=((i*137+s*.29)%130)/130;
     const x=(i%2?1:-1)*Math.floor(.02*W+(i*117.24)%(W*.54));
     box(i%3?p.lit+"94":p.neon+"77",g,W*.5+x*(1+t*.56),baseline+t*t*dh,Math.min(16,2+30*t),1);
   }
 };
}
