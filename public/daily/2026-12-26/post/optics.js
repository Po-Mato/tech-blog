import {sightline} from "../aerial/view.js";
import {sky,reading} from "../base/weather.js";
import {limit,lerp} from "../paint.js";
import {sample,altitude,radius} from "./fall.js";
import {spot} from "./score.js";

export const rim=radius+1;
export const apron=0.035;
export const delay=.47;
const smooth=q=>limit(q)**2*(3-2*limit(q));

export function weather(leg){
  return sky(reading([leg.station],{id:leg.station.id,day:"now",hour:leg.hour}));
}
// Trim the visible trail at the actual intersection with the edge of the
// snow. Scoring always uses the full, unclipped physical landing position.
export function boundary(x0,z0,dx,dz){
  const x=x0+dx,z=z0+dz;
  if(x*x+z*z<=rim*rim)return {x,z,out:false};
  const a=dx*dx+dz*dz,b=dx*x0+dz*z0,c=x0*x0+z0*z0-rim*rim;
  const k=(-b+Math.sqrt(b*b-a*c))/a;
  return {x:x0+dx*k,z:z0+dz*k,out:true};
}
function above(aim,curve,at){
  const q=sample(curve,at);
  return {...q,...boundary(aim.x/4,aim.z/4,q.x,q.z),landed:at>=curve.duration};
}

export function moment(view,t){
  const {leg,aim,phase}=view;
  const {a,b}=leg.options[aim.mode];
  const total=Math.max(a.duration,b.duration);
  const at=Math.max(0,Math.min(total,t));
  const packet=above(aim,b,at),echo=above(aim,a,at);
  return {at,total,packet,echo,a,b,t,baseX:aim.x/4,baseZ:aim.z/4,waiting:phase==="aim"&&t<=0};
}

// Public playfield uses east as +x, south as +z, north always at the top.
// A tilt-shifted close view follows the package only after the user lets go.
export function viewpoint(w,h,o,zoom=false,follow=false,review=false){
  const {packet:p,at,t,total,b}=o;
  const f=Math.max(w*1.36,h*1.53);
  const portrait=w/h<1.23;
  // Keep the target and the captured release point in the same frame.
  // The anchor remains fixed until this zoom ends, even during a drag.
  const base=typeof zoom==="object"&&zoom?[zoom.x/8,8,zoom.z/8,0,1.157,
    Math.max(38,Math.abs(zoom.x)*.365+7),Math.max(30,Math.abs(zoom.z)*.305+18)]:
    zoom?[0,2,0,0,1.157,38,30]:[0,4.3,-.96,0,portrait?.901:.738,85,portrait?72:65.3];
  if(follow&&!o.waiting){
    const pct=at/total;
    const front=b.east<-.14?-1:1;
    const target=[p.x,p.h+1.18,p.z,front*(.745-pct*.51),.383+pct*.184,29,20];
    const blend=review?1:smooth(t/.69)*smooth((total+delay-t)/.65);
    for(let i=0;i<base.length;i++)base[i]=lerp(base[i],target[i],blend);
  }
  const [x,y,z,yaw,pitch,span,rise]=base;
  const distance=f*Math.max(span/w,rise/h);
  const lens=sightline(x,y,-z,yaw,pitch,distance);
  const {pos,back,right,high}=lens;
  const field=360/Math.PI*Math.atan(h*.5/f);
  function project([x,y,z]){
    const a=x-pos[0],b=y-pos[1],c=z-pos[2];
    const dot=v=>a*v[0]+b*v[1]+c*v[2];
    const d=-dot(back);
    return [w*.5+f*dot(right)/d,h*.5-f*dot(high)/d,d];
  }
  function ground(px,py){
    const u=(px-w/2)/f,v=(h/2-py)/f;
    const ray=i=>u*right[i]+v*high[i]-back[i];
    if(ray(1)>-.00001)return null;
    const ahead=(apron-pos[1])/ray(1);
    return [pos[0]+ray(0)*ahead,pos[2]+ray(2)*ahead];
  }
  return {w,h,lens,focal:f,field,project,ground};
}
export function postcardTime(view){
  const o=moment(view,0);
  let t=Math.max(o.b.duration*.591,view.leg.options[view.aim.mode].lag+.373);
  // Even a delivery that drifts off the map deserves a visible package.
  while(t>.02&&moment(view,t).packet.out)t*=.9;
  return t;
}
export function aimAt(view,x,y,mode){
  const hit=view.ground(x,y);
  return hit?spot(hit[0]*4,hit[1]*4,mode):null;
}
export function within(view,input){
  for(const y of [apron,altitude+3.4]){
    const [x,z,d]=view.project([input.x/4,y,input.z/4]);
    if(d<=0||x<.04*view.w||x>.96*view.w||z<.042*view.h||z>.953*view.h)return false;
  }
  return true;
}
