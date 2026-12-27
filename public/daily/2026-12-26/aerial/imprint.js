import * as T from "../flight/engine.js";

// Ground contact and tapered winter shadows. Bake once in the same frame as
// the terrain, with the light direction used to shade the trees.
export function imprint(world){
  const {site,light,forest}=world;
  const {width,reach,pad}=site;
  const scale=site.level===2?5:site.level===1?3.35:2.65;
  const paper=document.createElement("canvas");
  paper.width=Math.ceil(width*scale);paper.height=Math.ceil(reach*scale);
  const c=paper.getContext("2d",{alpha:false});
  c.fillStyle="#fff";c.fillRect(0,0,paper.width,paper.height);
  c.scale(paper.width/width,paper.height/reach);
  c.translate(width*.5,pad);
  c.lineJoin="round";c.lineCap="round";
  for(const {points,width:span} of world.paths){
    c.beginPath();c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
    c.lineWidth=span*1.55;c.strokeStyle="#ff3f3fc0";c.stroke();
    c.lineWidth=span;c.strokeStyle="#ff0b0be3";c.stroke();
  }
  const sn=Math.sin(light.angle),cs=-Math.cos(light.angle);
  const extent=1.42+light.warm*1.67+light.night*.41;
  function cast(x,z,w,h,alpha){
    const a=w*cs,b=w*sn;
    const ex=x+h*sn,ez=z+h*cs;
    c.fillStyle=alpha;
    c.beginPath();
    c.moveTo(x-a*.8,z+b*.8);
    c.lineTo(x-sn*w,z-cs*w);
    c.lineTo(x+a*.8,z-b*.8);
    c.lineTo(x+h*sn*.28+a,z+h*cs*.28-b);
    c.lineTo(ex,ez);
    c.lineTo(x+h*sn*.28-a,z+h*cs*.28+b);
    c.closePath();c.fill();
  }
  for(const {x,z,size} of forest.trees){
    cast(x,z,size*.235,size*extent,"#0b123858");
    c.fillStyle="#0c245542";c.beginPath();
    c.arc(x,z,size*.385,0,Math.PI*2);c.fill();
  }
  for(const {x,z,size} of forest.rocks)cast(x,z,size,size*extent*.51,"#02175375");
  for(const {x,z,shadow,r,kind} of world.places){
    if(!shadow)continue;
    const thin=kind==="mast"||kind==="turbine"||kind==="windsock";
    cast(x,z,r*(thin?.32:.82),shadow*extent,"#01061978");
    c.fillStyle="#02042e64";c.beginPath();c.arc(x,z,r*.87,0,Math.PI*2);c.fill();
  }
  if(world.passage){
    const {point,land,kind,span}=world.passage;
    const step=kind==="rail"?5:24;
    for(let i=kind==="rail"?-55:-span;i<=span;i+=step){
      const [x,y,z]=point(i);
      cast(x,-z,.49,Math.max(.4,y-land(i))*extent,"#01214e6a");
    }
    if(kind==="rail"){
      c.beginPath();
      for(let i=-span;i<=span;i++){
        const [x,,z]=point(i);
        if(i===-span)c.moveTo(x,-z);else c.lineTo(x,-z);
      }
      c.lineWidth=2.6;c.strokeStyle="#02123475";c.stroke();
    }
  }
  const layer=new T.CanvasTexture(paper);layer.flipY=false;
  return layer;
}
