// Small, deterministic drawing tools. World units are independent of pixel density.
export const W=880,H=500,TAU=Math.PI*2;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const limit=(value,lo=0,hi=1)=>Math.min(hi,Math.max(lo,value));
export function random(seed=27){
  let state=seed>>>0;
  return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
}
export function mix(a,b,r){
  const t=limit(r);
  let out="#";
  for(let i=1;i<6;i+=2)out+=Math.round(lerp(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),t)).toString(16).padStart(2,"0");
  return out;
}
export function canvasFor(w,h,ratio=1){
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));
  const ctx=canvas.getContext("2d");
  ctx.scale(canvas.width/w,canvas.height/h);
  return ctx;
}
export function draw(c){
  function stops(g,colors){
    colors.forEach((color,i)=>Array.isArray(color)?g.addColorStop(...color):g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function linear(x,y,x1,y1,...colors){return stops(c.createLinearGradient(x,y,x1,y1),colors)}
  function radial(x,y,r,...colors){return stops(c.createRadialGradient(x,y,0,x,y,r),colors)}
  function path(points,fill,stroke,width=1,closed=false){
    c.beginPath();
    for(let i=0;i<points.length;){
      if(Array.isArray(points[i])){
        const p=points[i++];if(p.length===4)c.quadraticCurveTo(...p);else c.bezierCurveTo(...p);
      }else{
        const x=points[i++],y=points[i++];
        if(i===2)c.moveTo(x,y);else c.lineTo(x,y);
      }
    }
    if(closed)c.closePath();
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
  }
  function shape(color,...pts){path(pts,color,null,1,true)}
  function line(color,width,...pts){path(pts,null,color,width)}
  function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function round(x,y,w,h,r,color,edge,lineWidth=1){
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
    if(edge){c.strokeStyle=edge;c.lineWidth=lineWidth;c.stroke()}
  }
  function ellipse(x,y,rx,ry,color,angle=0,stroke,width=1){
    c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);c.fillStyle=color;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function at(x,y,scale,angle,paint){
    c.save();c.translate(x,y);if(angle)c.rotate(angle);c.scale(scale,scale);paint();c.restore();
  }
  function glow(x,y,r,color){
    box(x-r,y-r,r*2,r*2,radial(x,y,r,color,color.slice(0,7)+"00"));
  }
  c.lineJoin="round";c.lineCap="round";
  return {c,linear,radial,path,shape,line,box,round,ellipse,at,glow};
}
export function grain(d,w,h,alpha=.039,seed=321){
  const surface=canvasFor(147,151),r=random(seed);
  const image=surface.createImageData(147,151);
  for(let i=0;i<image.data.length;i+=4){
    const tone=r()>.495?254:3;
    image.data[i]=image.data[i+1]=image.data[i+2]=tone;
    image.data[i+3]=Math.round(255*r());
  }
  surface.putImageData(image,0,0);
  d.c.save();d.c.globalAlpha=alpha;d.box(0,0,w,h,d.c.createPattern(surface.canvas,"repeat"));d.c.restore();
}
const sunrise=[
  "#25386c","#917abc","#ffb3a4","#ffdeab","#fff6c2","#977ca7","#615f9c","#353e78","#192d59","#c7cee9","#909cce","#4c5793"
];
const day=[
  "#167abd","#60bbeb","#addff6","#ebf5ff","#fffac6","#88bedc","#5193c0","#256297","#113d67","#eefaff","#bbdbf3","#7aa2cf"
];
const golden=[
  "#37599a","#8e87c4","#fc9288","#ffd48f","#fff2ca","#ba7a9d","#7c6099","#474476","#29295d","#eae0ee","#b4a3d5","#746ba7"
];
const night=[
  "#08193d","#163c70","#385b92","#7195ba","#d6faff","#29497d","#193360","#0b2444","#07162e","#96bfdb","#5178a5","#254875"
];
const hours=[[0,night],[5,night],[7,sunrise],[8,sunrise],[10,day],[15,day],[17,golden],[18,golden],[20,night],[24,night]];
export function skyAt(hour){
  const k=hours.findIndex(([h])=>h>hour);
  const [t1,a]=hours[k-1],[t2,b]=hours[k];
  const [zenith,sky,haze,horizon,sun,far,mid,near,pine,snow,shade,shadow]=a.map((col,i)=>mix(col,b[i],(hour-t1)/(t2-t1)));
  const light=limit((hour-5)/4)*limit((20-hour)/4);
  const tint=limit((Math.abs(hour-12.5)-2.5)/2);
  return {zenith,sky,haze,horizon,sun,far,mid,near,pine,snow,shade,shadow,hour,light,tint};
}
const islands=new Set([102,115,169,170,184,185,188,189,268,294,295]);
const ports=new Set([90,104,105,106,112,129,130,138,140,152,159,162,165,168,235,243,262,266,277,296]);
const metro=new Set([98,108,119,131,133,143,146,155,156,181,232,239,253,255,279,257]);
const highlands=new Set([93,95,100,101,114,121,135,136,137,202,211,212,216,217,221,226,238,244,247,248,271,272,273,276,283,284,289]);
export function terrain(id){
  return islands.has(id)?"island":ports.has(id)?"harbor":metro.has(id)?"city":highlands.has(id)?"ridge":"country";
}
