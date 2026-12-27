import {lerp,limit} from "../paint.js";
import {subject,smooth} from "./survey.js";

// Hand-directed camera paths (azimuth, downward pitch, distance, bank).
// All positions are in miniature game units, never aeronautical values.
const shots=[
  [[.50,.154,27.5,.19],[-1.05,.44,40,-.22],[2.47,.27,27,.14]],
  [[-.73,.184,27.5,-.24],[.91,.53,40,.30],[-2.54,.19,31,-.18]],
  [[.93,.226,28,.27],[-.24,.22,38,.14],[2.20,.44,29,-.29]],
  [[-.51,.31,29,-.16],[-.91,.50,42,.27],[2.48,.25,28,.16]],
  [[.22,.198,29,-.11],[.73,.36,39,-.25],[-2.36,.42,27,.24]],
  [[-.72,.23,29,.22],[2.62,.37,45,.24],[2.48,.28,29,.14]],
  [[2.49,.355,27.5,-.19],[-.21,.30,39,-.18],[-2.40,.46,28,.27]],
  [[-.50,.249,28,-.18],[.84,.42,41,-.29],[2.76,.22,29,.09]],
  [[.15,.143,29,.12],[-.90,.44,40,.19],[2.62,.22,29,-.17]],
  [[-.25,.179,28,-.20],[.72,.42,42,-.25],[2.83,.21,29,.13]],
  [[.51,.18,28,.13],[-.70,.47,39,-.28],[2.23,.36,31,-.29]],
  [[-.52,.174,28,-.23],[.31,.25,39,.16],[2.49,.26,29,-.13]]
];
export const TAU=2*Math.PI;
export const pan=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
export function setup(plan,site){
  return [0,1,2].map(i=>({...subject(site,i,plan),
    lens:shots[plan.index]?.[i]??shots[plan.a%shots.length][i]}));
}
const point=(x,y,z)=>[x,y,-z];
export function sightline(cx,cy,along,yaw,pitch,distance){
  const sn=Math.sin(yaw),cs=Math.cos(yaw),up=Math.sin(pitch),forw=Math.cos(pitch);
  const pos=point(cx+distance*sn*forw,cy+distance*up,along-distance*cs*forw);
  const aim=point(cx,cy,along);
  const right=[cs,0,-sn],high=[-sn*up,forw,-cs*up],back=[sn*forw,up,cs*forw];
  return {pos,aim,right,high,back,distance,yaw,pitch,along};
}
function clearance(site,x,z,cx,cz,angle,tilt,length){
  // Move the whole formation clear of foreground relief throughout a pass.
  // Smooth maximum and a constant clearance prevent camera jitter over peaks.
  const eyeX=cx+length*Math.sin(angle)*Math.cos(tilt);
  const eyeZ=cz-length*Math.cos(angle)*Math.cos(tilt);
  const climb=length*Math.sin(tilt);
  let sum=0;
  for(let i=0;i<=8;i++){
    const t=i/8,xx=lerp(x,eyeX,t),zz=lerp(z,eyeZ,t);
    for(const lateral of [-5,0,5])for(const ahead of [-5,0,5]){
      const terrain=site.height(xx+lateral,zz+ahead)-t*climb;
      const bias=(Math.abs(lateral)+Math.abs(ahead))*.35;
      sum+=Math.exp((terrain-bias)*.26);
    }
  }
  return Math.log(sum)*3.846153846+2.1;
}

// u goes from -1 to 1. A setting used for the virtual camera is returned
// together with the model's transform so a saved exposure is reproducible.
export function take(plan,site,setup,index,u=0,clock=0){
  const shot=setup[index],wind=shot.wind;
  const [angle,low,far,bank]=shot.lens;
  const sign=Math.sign(angle),offset=plan.seed%19*.391+index*2.2;
  const push=wind?limit(wind.right/16,-1,1):0;
  const gust=wind?.drift||0,frost=wind?.frost||0;
  const wave=offset+u*(2.3+gust*1.5),pulse=wave*1.8;
  const yaw=angle+u*(index===1?.32:.27)+Math.sin(wave)*.045;
  const pitch=low-u*.063+.023*Math.sin(wave*.88);
  const distance=far*(1+.07*Math.sin(wave+.3));
  const z=site.length*shot.t+u*Math.min(site.length*.064,19);
  const x=push*1.9+Math.sin(wave)*(.61+gust*.53);
  const roll=bank-u*.135+.10*Math.cos(wave)+push*.20+.04*gust*Math.sin(pulse);
  // A mild off-axis pass gives the photographer a reason to pan. Keep
  // the aircraft within the sensor while the body rocks in the wind.
  const drift=sign*(index===1?-.121:index===2?.135:.082)+push*.077;
  const side=distance*limit(u*.132+Math.sin(wave)*.047+drift,-.271,.271);
  const pitchBias=index===1?-.074:index===2?.064:.018;
  const rise=distance*(pitchBias+u*.038+Math.cos(wave+1)*.047+frost*.027*Math.sin(pulse));
  const cx=x-side*Math.cos(yaw),cz=z-side*Math.sin(yaw);
  const lift=clearance(site,x,z,cx,cz,yaw,pitch,distance);
  const y=lift+Math.sin(wave-1)*.52;
  const lens=sightline(cx,y-rise,cz,yaw,pitch,distance);
  const plane={pos:point(x,y,z),roll,pitch:.052+.042*Math.sin(wave+.2),heading:.13*push-.072*Math.cos(wave),
    spin:clock*34+wave,trail:.5+gust*.5};
  return {index,u,t:z/site.length,shot,plane,lens,clock,plan};
}
export function projector(lens,w,h){
  const {pos,right,high,back}=lens;
  const measure=Math.min(w/1.12,h);
  const focal=measure*1.05;
  const field=360/Math.PI*Math.atan(h*.5/focal);
  const dot=(x,y,z,v)=>x*v[0]+y*v[1]+z*v[2];
  function project(x,y,z){
    x-=pos[0];y-=pos[1];z-=pos[2];
    const d=-dot(x,y,z,back);
    return [w*.5+focal*dot(x,y,z,right)/d,h*.5-focal*dot(x,y,z,high)/d,d];
  }
  return {lens,w,h,measure,focal,field,project};
}
export function aimAt(cam,projection,region){
  const {lens,w,h,field}=projection;
  cam.fov=field;cam.aspect=w/h;
  cam.position.fromArray(lens.pos);cam.lookAt(...lens.aim);
  if(region)cam.setViewOffset(w,h,region.x,region.y,region.w,region.h);
  else if(cam.view?.enabled)cam.clearViewOffset();
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
}
export function lightAt(hour){
  const dawn=1-smooth(7,9,hour),dusk=smooth(15,18,hour);
  const night=Math.max(1-smooth(5,7,hour),smooth(17,20,hour));
  return {warm:Math.max(dawn,dusk)*(1-night),night};
}
