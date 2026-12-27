import {lerp,limit} from "../paint.js";
import {take} from "./view.js";

// Miniatures placed for six specific landscape shots, not a railway map.
// Paths use the local camera frame for composition. Every support reaches
// the illustrated terrain. Keep them independent of the numeric profile.
const scenery={
  0:["lift",7,.31],
  1:["rail",-3,.21],
  2:["lift",0,-.36],
  5:["rail",-4,-.27],
  7:["rail",-6,.18],
  11:["lift",5,-.18]
};

export function passage(world){
  const {site,plan,shots}=world;
  if(!Object.hasOwn(scenery,plan.index))return null;
  const [kind,z0,tilt]=scenery[plan.index];
  const tram=kind==="lift",span=tram?36:59;
  const {lens}=take(plan,site,shots,1);
  const z=shots[1].t*site.length;
  const a=lens.yaw,cs=Math.cos(a),sn=Math.sin(a);
  const sweep=x=>z0+tilt*x+(tram?0:3.71*Math.sin(.105*x+.69));
  const uv=(x,offset=0)=>{
    const along=sweep(x)+offset;
    return [x*cs-along*sn,z+x*sn+along*cs];
  };
  const land=(x,w=0)=>site.height(...uv(x,w));
  const max=(x,w)=>Math.max(land(x),land(x,-w),land(x,w));
  // Suspension is lower at mid-span. Increase the lower attachment
  // when the line would graze a ledge between two towers.
  const ends=[];
  let height;
  if(tram){
    for(let i=0;i<=3;i++)ends.push(max(-span+24*i,1.61)+7.2);
    height=x=>{
      const s=limit((x+span)/24,0,3),i=Math.min(2,Math.floor(s)),u=s-i;
      return lerp(ends[i],ends[i+1],u)-3.4*u*(1-u);
    };
    for(let i=0;i<3;i++){
      for(let j=0;j<=48;j++){
        const x=i*24-span+j/2;
        const extra=max(x,2)+5.35-height(x);
        if(extra>0){ends[i]+=extra;ends[i+1]+=extra}
      }
    }
  }else{
    // Smooth an elevated viaduct over the local relief. The models have
    // exaggerated vertical scales and are not engineering measurements.
    const radius=6,count=span*2+1;
    const samples=Array.from({length:count},(_,i)=>max(i-span,1)+1.45);
    for(let i=1;i<count;i++)samples[i]=Math.max(samples[i-1]-.17,samples[i]);
    for(let i=count-2;i>=0;i--)samples[i]=Math.max(samples[i+1]-.17,samples[i]);
    for(let j=0;j<4;j++){
      const old=samples.slice();
      for(let i=0;i<count;i++){
        let total=0;
        for(let k=-radius;k<=radius;k++)total+=old[limit(i+k,0,count-1)];
        samples[i]=total/(radius*2+1);
      }
    }
    height=x=>{
      const i=limit(x+span,0,count-1),u=Math.min(count-2,Math.floor(i));
      return lerp(samples[u],samples[u+1],i-u);
    };
  }
  function point(x,offset=0,dy=0){
    const [a,b]=uv(x,offset);
    return [a,height(x)+dy,-b];
  }
  const bearing=x=>a+Math.atan((sweep(x+.5)-sweep(x-.5)));
  const slope=x=>Math.atan2(height(x+.5)-height(x-.5),Math.hypot(1,sweep(x+.5)-sweep(x-.5)));
  function away(x,along,r){
    const u=x*cs+(along-z)*sn,v=(along-z)*cs-x*sn;
    return Math.abs(u)>span+2+r||Math.abs(v-sweep(u))>r+(tram?2.27:1.77);
  }
  return {kind,span,point,land,bearing,slope,away,ends};
}
