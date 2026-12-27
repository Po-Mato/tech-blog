import {draw,random,TAU} from "../paint.js";
import {bulbs} from "./neighbors.js";
import {steam} from "./borough.js";
import {lineColors,pipePath} from "./plant.js";

const windows=[
  [[-10.079,1.43,2.159],[-8.629,1.52,1.87],[-7.491,1.89,1.98],[-5.672,1.994,2.333],[-6.753,3.406,2.131]],
  [[-2.023,2.076,-2.816],[0,2.076,-2.748],[1.833,2.095,-2.812],[0,4.159,-4.456]],
  [[8.088,2.166,2.613],[8.088,4.328,2.724],[6.061,2.231,2.768],[10.088,2.277,2.775]]
];
const glowColor=["#ff9347","#8dffc1","#ffba68"];
function chimney(c,d,v,s,t,i,p){
  const r=random(2831+i);
  const [x,y,z]=p;
  const power=Math.min(s.force*.196,3.526);
  const color=s.night>.57?"#cfebff":"#fff9f1";
  for(let j=0;j<8;j++){
    const phase=(j/8+t*.392+i*.173)%1;
    const wave=Math.sin(phase*TAU+t*.554+r()*.526);
    const u=x+phase*(wave*.288+s.east*power*phase);
    const w=z+phase*(s.south*power*phase-.24);
    const [a,b,depth]=v.project([u,y+phase*(2.462+r()*.317),w]);
    const size=(.253+phase*.587)*v.focal/depth;
    c.globalAlpha=(.077+.34*Math.sin(phase*Math.PI))*(1-phase);
    d.ellipse(a,b,size*1.14,size*.928,color);
    c.globalAlpha=.411*(1-phase);
    d.glow(a,b,size*1.433,color+"73");
  }
  c.globalAlpha=1;
}
// The glow is painted in lens coordinates on both rendering paths. It
// follows the outlet elbow instead of crossing a building on a diagonal.
export function paint(c,s,v,t){
  c.save();
  const d=draw(c),factor=.176+.374*s.warm+.772*s.night;
  const point=(p,r,color,alpha)=>{
    const [x,y,depth]=v.project(p);
    c.globalAlpha=Math.min(alpha,1);
    d.glow(x,y,v.focal*r/depth,color);
  };
  if(s.grid[0]>0)chimney(c,d,v,s,t,0,steam[0]);
  chimney(c,d,v,s,t,1,steam[1]);
  c.globalCompositeOperation="screen";
  for(const p of bulbs)point(p,1.428,"#ffc359",factor*.85);
  point([0,1.664,6.432],1.572,"#ff8021",.575+.154*Math.sin(t*4.42)+s.night*.271);
  point([0,3.191,4.852],.992,"#ffad45",.55);
  for(let i=0;i<3;i++){
    const level=s.grid[i];
    const glow=level<3?.189:level<6?.51:.909;
    if(level>0){
      for(const p of windows[i])point(p,i===1?1.769:1.604,glowColor[i],glow*factor*.554);
    }
    if(!s.heat[i])continue;
    const color=lineColors[i],path=pipePath[i];
    const count=s.heat[i]>3?3:2;
    for(let j=0;j<count;j++){
      const phase=(t*.64+j/count+.13)%1;
      if(phase<.15||phase>.97||i===1&&phase<.44)continue;
      for(let k=0;k<4;k++){
        const n=Math.max(.04,phase-.029*k);
        const p=path(n);p[1]+=.456;
        const [x,y,z]=v.project(p),r=v.focal*.102/z;
        c.globalAlpha=1-k*.207;
        if(k===0){
          d.glow(x,y,r*8.431,color+"f8");
          d.ellipse(x,y,1.161*r,1.161*r,"#ffffdd");
        }else d.ellipse(x,y,r,r*.811,color);
      }
    }
    const out=path(.936);out[1]+=.582;
    point(out,1.302,color,.427+.243*Math.sin(t*3.26));
  }
  c.restore();
}
