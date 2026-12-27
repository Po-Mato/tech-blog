import {limit} from "../paint.js";
import {take,setup,projector} from "./view.js";

// The film frame is 4:3. Distances and the score use a common sensor unit,
// independent of the screen crop. A photo can be reconstructed from a short
// set of parameters, without storing canvas data or asking for a camera.
export const filters=["원본","귤빛","빙하","은염"];
export const exposed=(index=0)=>({index,u:-1,x:0,y:0,zoom:120,frame:0,skin:0,filter:0});
export const span=zoom=>92/zoom;
export const lengthOf=(shot,plan)=>12.9-limit(plan.index,0,11)*.18-1.52*(shot.wind?.drift||0)-.56*(shot.wind?.frost||0);
export const timeOf=(shot,plan,u)=>(u+1)*.5*lengthOf(shot,plan);
export const labelFor=({index})=>["출발","풍경","도착"][index];

export function pose(world,state){
  const {index,u}=state;
  const {plan,site,shots}=world;
  return take(plan,site,shots,index,u,timeOf(shots[index],plan,u));
}
export function localPoint(plane,x,y,z){
  const {pitch:t,heading:h,roll:r,pos}=plane;
  const u=Math.cos(r)*x-Math.sin(r)*y,k=Math.sin(r)*x+Math.cos(r)*y;
  const a=Math.cos(t)*k-Math.sin(t)*z,b=Math.sin(t)*k+Math.cos(t)*z;
  return [pos[0]+Math.cos(h)*u+Math.sin(h)*b,pos[1]+a,pos[2]-Math.sin(h)*u+Math.cos(h)*b];
}
// A single conservative envelope for the five playable airframes. Use
// projected box corners for clipping, and a smaller set of points tied to
// the wing tips to judge magnification. No paint or unlock changes points.
export const volumes=[
  [1.02,-1.69,2.13,-4.04,3.84],
  [2.02,-1.69,2.18,-3.14,3.79],
  [3.02,-.57,2.18,-2.4,3.64],
  [4.03,-1.29,1.71,-2.05,1.69],
  [5.02,-1.12,1.71,-1.99,1.11],
  [5.37,-.47,1.81,-1.73,1.06]
];
const hull=volumes.flatMap(([r,low,high,front,back])=>
  [-r,r].flatMap(x=>[low,high].flatMap(y=>[front,back].map(z=>[x,y,z]))));
function track(shot,precise=false){
  const {plane,lens}=shot;
  const {project}=projector(lens,1.6,1);
  const [cx,cy]=project(...plane.pos);
  const bounds=[[-5.27,.34,-.03],[5.27,.34,-.03],[0,.19,-3.83],[0,1,3.76],[0,-1.07,.11],[0,1.39,.13]];
  const tips=bounds.map(p=>{
    const [x,y]=project(...localPoint(plane,...p));
    return [x-.8,y-.5];
  });
  const x=cx-.8,y=cy-.5;
  const size=Math.max(...tips.map(([u,v])=>Math.hypot(x-u,y-v)))*2;
  const corners=precise?hull.map(p=>{
    const [u,v]=project(...localPoint(plane,...p));
    return [u-.8,v-.5];
  }):tips;
  return {x,y,tips:corners,size};
}
// Changing aircraft has no impact on scoring. Both the distance and the
// distance from the aim point are constant across devices and mesh density.
export function goal(plan,site,shots,index){
  const onMark=take(plan,site,shots,index,0,0);
  const point=track(onMark),scale=point.size;
  const lens=[123,112,157][index]+[0,4,8,-6][(plan.a+plan.b+index)%4];
  const reach=Math.ceil(92/(1.098-2*Math.abs(point.x)));
  const vertical=Math.ceil(69/(.97-2*Math.abs(point.y)));
  return Math.round(limit(scale/span(Math.max(lens,reach,vertical)),.30,.66)*1000)/1000;
}
export const sizeOnFilm=(world,index)=>world.goals[index];
export function frameIn(v,settings){
  const {x,y,zoom}=settings,w=span(zoom)*v.measure,h=w*.75;
  const left=v.w*.5+x*v.measure-w*.5,top=v.h*.5+y*v.measure-h*.5;
  return {x:left,y:top,w,h,cx:left+w*.5,cy:top+h*.5};
}
export function fit(settings,v){
  settings.zoom=Math.round(limit(settings.zoom,100,200));
  const k=span(settings.zoom),mx=Math.max(.001,Math.min(.42,(v.w/v.measure-k)*.5-.006));
  const my=Math.max(.001,Math.min(.31,(v.h/v.measure-.75*k)*.5-.006));
  settings.x=limit(settings.x,-mx,mx);settings.y=limit(settings.y,-my,my);
  return settings;
}
export function center(settings,photo){
  const {x,y}=track(photo);settings.x=x;settings.y=y;
}
function rank(points){return points>=92?3:points>=76?2:points>=55?1:0}
export function measure(world,settings,photo=pose(world,settings)){
  const {index,u,x,y,zoom}=settings,goal=sizeOnFilm(world,index);
  const subject=track(photo,true),width=span(zoom);
  const error=Math.hypot(subject.x-x,subject.y-y)/width;
  const scale=subject.size/width,ratio=scale/goal;
  const entire=subject.tips.every(([a,b])=>Math.abs(a-x)<=width*.492&&Math.abs(b-y)<=width*.367);
  const position=Math.round(50*limit(1-Math.max(0,error-.024)/.255));
  const lens=Math.round(25*limit(1-Math.max(0,Math.abs(ratio-1)-.045)/.52));
  const timing=Math.round(25*limit(1-Math.max(0,Math.abs(u)-.09)/.85));
  const visible=Math.abs(subject.x-x)<width*.5&&Math.abs(subject.y-y)<width*.375;
  const score=!visible?0:Math.min(entire?100:49,position+lens+timing);
  const grade=rank(score);
  const hint=!entire?"비행기를 네모 안에 넣어 보세요":position<41?"가운데 점을 기체에 맞춰 보세요":
    lens<21?(ratio<1?"조금 더 확대해 보세요":"조금 더 줄여 보세요"):
    timing<21?(u<0?"중앙 눈금까지 기다리세요":"시간을 조금 되돌려 보세요"):"지금 촬영하세요";
  return {subject,goal,position,lens,timing,score,grade,entire,hint,ratio};
}
export function focus(world,settings){
  const photo=pose(world,settings);
  const subject=track(photo);
  settings.zoom=Math.round(limit(92*sizeOnFilm(world,settings.index)/subject.size,100,200));
  center(settings,photo);
  return settings;
}
const fixed=n=>Math.round(n*10000)/10000+0; // Canonicalise negative zero before sharing.
export function rounded(settings){
  const {index,u,x,y,zoom,frame,skin,filter}=settings;
  return {index,u:fixed(u),x:fixed(x),y:fixed(y),zoom,frame,skin,filter};
}

// A score is local to the camera system. A zero-height surface yields
// exactly the same lens-relative offsets and is sufficient to check saves.
export function scoring(plan){
  const site={tr:plan.tr,length:360*Math.min(1,plan.tr.distance/10),height:()=>0,value:()=>0};
  const shots=setup(plan,site);
  const goals=shots.map(({index})=>goal(plan,site,shots,index));
  return {plan,site,shots,goals};
}
