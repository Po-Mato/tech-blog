import {coast,borders} from "./outline.js";
import {draw,limit,TAU} from "./paint.js";
import {tour} from "./expedition.js";

const land=new Path2D(coast),lines=new Path2D(borders);
const gold="#ffdf6d",ink="#082038",pearl="#e7fbf5",mint="#50ffc4";
const W=720,H=646,X=80,Y=36;
// Title anchors sit outside crowded groups. The leader ends at the exact station.
// The same label bounds are also used as targets on the touch map.
const anchors=new Map([
  [156,[126,353]],[216,[548,202]],[108,[152,168]],[159,[543,400]],
  [99,[111,184]],[98,[244,205]],[95,[259,56]],[100,[499,90]],
  [273,[222,256]],[272,[368,156]],[277,[570,242]],[152,[574,351]],
  [252,[123,465]],[251,[107,380]],[243,[144,295]],[115,[580,102]],
  [102,[77,79]],[169,[84,534]],[165,[147,364]],[168,[450,492]],
  [184,[146,507]],[188,[352,524]],[189,[381,607]],[185,[90,599]]
]);
function grid(d,width,height){
  const c=d.c;
  d.box(0,0,width,height,d.radial(width*.54,height*.4,height*.97,"#134361","#092943","#061e32"));
  c.beginPath();
  for(let i=width/2%52;i<width;i+=52){c.moveTo(i,0);c.lineTo(i,height)}
  for(let j=height/2%52;j<height;j+=52){c.moveTo(0,j);c.lineTo(width,j)}
  c.lineWidth=.85;c.strokeStyle="#8bd8fd1c";c.stroke();
  for(let i=width/2%104;i<width;i+=104){
    for(let j=height/2%104;j<height;j+=104){
      d.line("#80cae544",1.3,i-3,j,i+3,j);d.line("#80cae544",1.3,i,j-3,i,j+3);
    }
  }
}
function geography(d){
  const c=d.c;
  c.save();c.translate(X,Y);
  for(const [size,color] of [[30,"#55d6ed09"],[18,"#55d6ed0d"],[8,"#55d6ed12"]]){
    c.strokeStyle=color;c.lineWidth=size;c.stroke(land);
  }
  c.fillStyle=d.linear(10,500,425,35,"#156676","#228a95","#2c9ab1");c.fill(land,"evenodd");
  c.save();
  c.clip(land,"evenodd");
  c.strokeStyle="#144969a3";c.lineWidth=1.4;c.stroke(lines);
  c.strokeStyle="#b1f9fcb0";c.lineWidth=.9;c.translate(0,1.3);c.stroke(lines);
  c.restore();
  c.lineWidth=1.5;c.strokeStyle="#96f9edbb";c.stroke(land);
  d.ellipse(577.7,154,2.2,2.2,"#78d6d3");
  c.restore();
}
function compass(d,x,y){
  const c=d.c;
  for(const r of [31,36])d.ellipse(x,y,r,r,"transparent",0,"#89c6d781",1.2);
  for(let i=0;i<32;i++)d.at(x,y,1,i*TAU/32,()=>{
    d.line("#bbf5eeaa",1,0,-36,0,i%4?-33:-29);
    if(i%8)return;
    const z=i===0?46:40;
    d.shape(i===0?gold:"#b0d4d8",0,-z,6,0,-6,0);
    d.shape(i===0?"#ff9548":"#5a97a8",0,-z,6,0,0,0);
  });
  d.ellipse(x,y,4,4,ink,0,pearl,1.5);
  c.font="500 18px Meter, monospace";c.textAlign="center";
  c.fillStyle=pearl;c.fillText("N",x,y-52);
}
function stitch(d,route){
  const c=d.c;
  c.beginPath();
  for(const [i,p] of route.entries()){
    if(i===0){c.moveTo(p.x,p.y);continue}
    const a=route[i-1];
    const u=p.x-a.x,v=p.y-a.y;
    c.quadraticCurveTo((p.x+a.x)/2-v*.17,(p.y+a.y)/2+u*.17,p.x,p.y);
  }
  c.lineWidth=6;c.strokeStyle="#082e50bf";c.stroke();
  c.setLineDash([7,7]);c.lineWidth=3.2;c.strokeStyle=gold;c.stroke();
  c.setLineDash([]);
}
function dot(d,p,r,edge=ink){
  const {x,y,done,active}=p;
  if(active){
    d.glow(x,y,43,"#ffd43f6c");
    d.ellipse(x,y,r+6,r+6,"#ffbc2926",0,gold,2);
  }
  d.ellipse(x,y,r,r,active?gold:done?mint:pearl,0,edge,2);
  if(done){
    d.at(x,y,r/8,0,()=>d.line(ink,2.2,-3.9,.1,-1.2,3.2,4.4,-3.2));
  }else if(r>8)d.ellipse(x,y,3.6,3.6,ink);
}
export function mapArt(c,width,height,points,item,stamps,{print=false}={}){
  const scale=Math.min(width/W,height/H),left=(width-W*scale)/2,top=(height-H*scale)/2;
  const d=draw(c);
  c.save();c.beginPath();c.rect(0,0,width,height);c.clip();
  c.translate(left,top);c.scale(scale,scale);
  c.save();c.translate(-left/scale,-top/scale);
  grid(d,width/scale,height/scale);
  c.restore();
  geography(d);compass(d,610,509);
  const size=print?19:limit(14/scale,17.5,30.5);
  c.font="600 "+size*.87+"px Frost,sans-serif";
  c.textAlign="center";c.fillStyle="#96c8dd";
  c.fillText("동   해",584,313);c.fillText("서   해",66,261);
  const placed=points.map(({id,name,x,y})=>({id,name,x:x+X,y:y+Y,done:!!stamps[id],active:id===item.id}));
  const visible=tour(item.trip)?.stops.map(([id])=>id)??[item.id];
  const route=visible.map(id=>placed.find(s=>s.id===id));
  for(const p of placed.filter(p=>!visible.includes(p.id)).sort((a,b)=>a.done-b.done)){
    dot(d,p,p.done?7.7:4.15,p.done?"#092f42":"#0b5565");
  }
  if(route.length>1)stitch(d,route);
  const labels=[];
  for(const p of route){
    const {x,y,active,done}=p;
    c.font="750 "+size+"px Frost,sans-serif";
    const w=c.measureText(p.name).width+size*1.46,h=size*1.95;
    const [tx,ty]=anchors.get(p.id)||[x>325?Math.min(613,x+w*.6+34):Math.max(97,x-w*.6-34),y<90?y+63:y-51];
    const a=limit(tx,w/2+10,W-w/2-10),b=limit(ty,h/2+10,H-h/2-10);
    const edge=active?gold:done?mint:"#bae4f5";
    d.line(ink,4,x,y,a,b);d.line(edge,2,x,y,a,b);
    d.round(a-w/2,b-h/2,w,h,9,active?gold:ink,edge,1.65);
    c.fillStyle=active?ink:done?mint:pearl;c.fillText(p.name,a,b+size*.331);
    labels.push({a,b,w,h,id:p.id});
  }
  for(const p of route.sort((a,b)=>a.active-b.active))dot(d,p,p.active?12:9);
  c.restore();
  return (px,py)=>{
    const u=(px-left)/scale,v=(py-top)/scale;
    for(const {a,b,w,h,id} of labels)if(Math.abs(a-u)<=w/2&&Math.abs(b-v)<=h/2)return [id];
    const q=placed.map(p=>({id:p.id,dist:scale*Math.hypot(p.x-u,p.y-v)})).sort((a,b)=>a.dist-b.dist);
    const nearby=q.filter(p=>p.dist<=Math.min(22,q[0].dist+11)).map(p=>p.id);
    return nearby.length>1&&q[0].dist<4&&q[1].dist>8?[q[0].id]:nearby;
  };
}
