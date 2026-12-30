import {car} from "./car.js";
import {lamp,sign,object} from "./lights.js";
import {THEMES,scene} from "./scenery.js";
import {LANE,EDGE,STEP,clamp} from "./track.js";

const skyMaps=[];
function poly(g,c,a,b,cx,d){
 g.fillStyle=c;g.beginPath();
 g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(cx[0],cx[1]);g.lineTo(d[0],d[1]);g.closePath();g.fill();
}
function band(g,c,a,b,l,r) {
 poly(g,c,[a.x+a.k*l,a.y],[a.x+a.k*r,a.y],[b.x+b.k*r,b.y],[b.x+b.k*l,b.y]);
}
const projection=({x,y,k,z},width,offset)=>({x:x+k*offset,y,w:k*width,z});
export function makeRenderer(canvas) {
  const g=canvas.getContext("2d",{alpha:false});
  let W,H,lastWidth,lastHeight;
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h||w===lastWidth&&h===lastHeight)return;
    lastWidth=w;lastHeight=h;
    const f=Math.min(1,850/w,575/h);
    W=canvas.width=Math.round(w*f);H=canvas.height=Math.round(h*f);
    g.imageSmoothingEnabled=false;
  }
  function draw(s,ghost=null,paint=0,reduce=false) {
   resize();if(!W)return;
   const {track,s:at,x,speed,elapsed,vx}=s;
   const p=THEMES[track.market],bearing=track.bend(at);
   const small=W/H<1.15,cY=Math.round(H*(small?.358:.38));
   const ahead=clamp(W/H, .64,2.35);
   const baseHalf=Math.min(W*(small?.52:.43),H*.98);
   const focal=baseHalf*10/EDGE;
   const pitch=(H*(small?.817:.848)-cY)*10;
   const cam=x*.59;
   const dir=clamp(bearing*4100,-11,11);
   const sky=skyMaps[track.market]??=scene(track.market);
   sky(g,W,H,cY,reduce?0:Math.sin(at/380)*42+dir*3+cam*4,at);
   // Project integrated centreline positions in camera space. Fixed world grid
   // keeps the striping and objects stationary as the viewpoint advances.
   const camera=at-10,first=Math.floor(camera/STEP)*STEP+STEP, strips=[];
   let offset=0, slope=0,prev=0;
   const limit=small?288:400;
   for(let i=first;i<=camera+limit;i+=STEP) {
     const z=i-camera;
     const ds=z-prev, bend=track.bend(i)*(.94+.04*ahead)*Math.exp(-Math.max(0,z-66)/184);
     offset+=slope*ds+bend*ds*ds*.5;
     slope+=bend*ds;prev=z;
     const k=focal/z;
     strips.push({z,s:i,x:W/2+k*(offset-cam),y:cY+pitch/z,k});
   }
   // Event projection interpolates the real road position, not its screen delta.
   const point=(position)=>{
     const v=(position-first)/STEP;
     const floor=Math.floor(v);
     if(floor<0||floor>=strips.length-1)return null;
     const a=strips[floor],b=strips[floor+1],k=focal/(position-camera);
     const offset=(a.x-W/2)/a.k*(1-v+floor)+(b.x-W/2)/b.k*(v-floor);
     return {k,x:W/2+offset*k,y:cY+pitch/(position-camera),z:position-camera};
   };
   for(let i=strips.length-1;i>0;i--){
     const a=strips[i],b=strips[i-1];
     if(a.y>H+3)continue;
     const n=Math.round(a.s/STEP),alt=(n&1)===0;
     b.y=Math.max(a.y+.25,b.y);
     band(g,alt?p.road:p.alt,a,b,-6.58,6.58);
     band(g,"#211d39",a,b,-6.46,-5.8);band(g,"#211d39",a,b,5.8,6.46);
     if(n%3!==0){
       for(const lane of [-1.8,1.8])band(g,"#c2c1cb",a,b,lane-.065,lane+.065);
     }
     for(const d of [-1,1]){
       band(g,alt?p.edge:"#ffe7bb",a,b,5.57*d,5.91*d);
       band(g,p.line,a,b,5.31*d,5.41*d);
       const low=a.x+6.4*d*a.k,high=b.x+6.4*d*b.k;
       poly(g,alt?"#3d4059":"#454960",[low,a.y+1],[low,a.y-a.k*.78],[high,b.y-b.k*.78],[high,b.y+1]);
       poly(g,alt?p.light:p.post,[low,a.y-a.k*.71],[low,a.y-a.k*.85],[high,b.y-b.k*.85],[high,b.y-b.k*.71]);
     }
   }
   // Bridge deck and speed strips
   const items=[];
   for(const a of strips){
     if(a.z<6||a.z>235||a.s%32)continue;
     for(const side of [-1,1])items.push({at:a.s,draw:()=>lamp(g,a.x+6.22*side*a.k,a.y,a.k*.067,side,p)});
   }
   for(const marker of track.markers){
     const a=point(marker.at);
     if(!a||a.z<6||a.z>244)continue;
     if(marker.finish){
        for(let y=0;y<3;y++)for(let j=0;j<16;j++){
          const a0=point(marker.at+y*.65),b=point(marker.at+(y+1)*.65);
          if(a0&&b)band(g,(y+j)%2?"#160e25":"#f9eddf",a0,b,(j-8)*.69,(j-7)*.69);
        }
     }
     items.push({at:marker.at,draw:()=>sign(g,a.x,a.y,11.5*a.k,marker,p.light)});
   }
   for(const group of [track.gates,track.hazards])for(const item of group){
     if(item.at<at-2.25||item.at-at>160)continue;
     const a=point(item.at);if(!a)continue;
     const b=projection(a,item.type?2.15:3.04,item.lane*LANE);
     if(!item.type){
       for(let k=0;k<3;k++){
         const z0=point(item.at-3-k*2),z1=point(item.at-3.55-k*2);
         if(z0&&z1)band(g,"#4dcdbf",z0,z1,item.lane*LANE-.85,item.lane*LANE+.85);
       }
     }
     items.push({at:item.at,draw:()=>object(g,b.x,b.y,b.w,item.type||"gate",reduce?0:elapsed*6)});
   }
   const roll=speed<8?0:clamp(vx/14+dir*.021,-1,1);
   if(ghost&&ghost.s>at+1&&ghost.s<at+118) {
     const a=point(ghost.s);
     if(a)items.push({at:ghost.s,draw:()=>{
       g.save();g.globalAlpha=.47;
       car(g,a.x+ghost.x*a.k,a.y,a.k*2.24,1,0,false,false,0,true);g.restore();
     }});
   }
   items.sort((a,b)=>b.at-a.at);
   items.forEach(it=>it.draw());
   if(s.boosting&&!reduce) {
     for(let i=0;i<17;i++){
       const t=((elapsed*1.7+i*.389)%1);
       const dx=(i%2?1:-1)*W*(.25+.39*t),dy=H*(.84*(i%5)/5-.3)*t;
       g.strokeStyle=i%4===0?"#f3edff90":"#93f9ff99";g.lineWidth=1;
       g.beginPath();g.moveTo(W*.5+dx,cY+dy);g.lineTo(W*.5+dx*1.2,cY+dy*1.2);g.stroke();
     }
   }
   const carY=cY+pitch/10;
   const carW=baseHalf*2.22/EDGE;
   const carX=W*.5+(x-cam)*focal/10;
   if(!reduce && Math.abs(vx)>6&&speed>20){
     for(const side of [-1,1]){
       const start=carX+carW*.35*side;
       g.fillStyle="#0a0c2355";g.fillRect(start,carY,carW*.09,carW*.54);
       for(let j=0;j<6;j++){
         const t=((elapsed*2+j*.185)%1);
         g.fillStyle="#ffd5aa70";g.fillRect(start-vx*t*1.15,carY+carW*t*.28,2+t*6,2+t*5);
       }
     }
   }
   car(g,carX,carY,carW,paint,roll,s.boosting,s.brake,elapsed);
   if(s.kind==="bump"&&s.flash>.46){
     g.fillStyle="#ff6553";g.fillRect(0,0,5,H);g.fillRect(W-5,0,5,H);
   }
  }
  return {draw,resize};
}
