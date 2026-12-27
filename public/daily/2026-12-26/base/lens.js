import {sightline} from "../aerial/view.js";
import {lerp} from "../paint.js";

// Focus x,y,z, azimuth, elevation, frame width, minimum vertical span.
export const angles={
  field:[0,1.3,0,.31,.65,37.5,24],
  flight:[-3.38,1.26,5.32,-1.15,.415,12.7,7.87],
  tower:[-3,4.4,-5.48,.59,.32,18,12.5],
  studio:[10.59,3.04,-.12,-.49,.4,13.9,10.6],
  hangar:[-9,2,-1,.22,.31,15,8.6],
  post:[2.14,4,-2.89,.45,.39,17.8,13.6],
  power:[7.58,3.49,-6.12,-.677,.49,11,8.8]
};
export function blend(a,b,t){
  return a.map((v,i)=>i===3?v+Math.atan2(Math.sin(b[i]-v),Math.cos(b[i]-v))*t:lerp(v,b[i],t));
}
export const scaled=(value,width,height,zoom=1)=>{
  const [x,y,z,yaw,pitch,w,h]=value;
  const lens=sightline(x,y,-z,yaw,pitch,0);
  const f=Math.max(width*1.87,height*1.45);
  const required=f*Math.max(w/width,h/height);
  if(w<26)return [x,y,z,yaw,pitch,required/zoom];
  // Fit the near rim, roof masts, and the back row while turning the base.
  const {back,high,right}=lens;
  const dot=(a,b,c,n)=>a*n[0]+b*n[1]+c*n[2];
  let need=0;
  function cover(a,b,c){
    const d=dot(a,b-y,c,back);
    const xx=2.065*Math.abs(dot(a,b-y,c,right))/width;
    const yy=2.057*Math.abs(dot(a,b-y,c,high))/height;
    need=Math.max(need,d+f*Math.max(xx,yy));
  }
  for(const a of [-1,1])for(const c of [-1,1]){
    for(let i=0;i<=6;i++){
      const t=i*Math.PI/12,u=a*(12.2+4.4*Math.cos(t)),v=c*(7.2+4.4*Math.sin(t));
      cover(u,0,v);cover(u*.94,-2.8,v*.94);
    }
  }
  for(const p of [[-3,10.4,-5],[-12.4,9.6,-7],[2,10,-1.5],[10.5,6.5,0],[9,7,-6]])cover(...p);
  return [x,y,z,yaw,pitch,lerp(required,need,Math.min(1,(w-26)/9))/zoom];
};
export function lensFor(view,width,height,zoom=1){
  const [x,y,z,yaw,pitch,distance]=scaled(view,width,height,zoom);
  const lens=sightline(x,y,-z,yaw,pitch,distance);
  const {pos,right,high,back}=lens;
  const focal=Math.max(width*1.87,height*1.45);
  const field=360/Math.PI*Math.atan(height*.5/focal);
  function project(p){
    const x=p[0]-pos[0],y=p[1]-pos[1],z=p[2]-pos[2];
    const dot=v=>x*v[0]+y*v[1]+z*v[2];
    const d=-dot(back);
    return [width*.5+focal*dot(right)/d,height*.5-focal*dot(high)/d,d];
  }
  return {lens,focal,field,project,w:width,h:height};
}
