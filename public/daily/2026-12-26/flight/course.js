import {conditions,knownTerrain,missions,goalLabel} from "./missions.js";
import {random,limit} from "../paint.js";

const pattern={
  q:[-.64,.59],u:[0,.68],e:[.64,.59],
  l:[-.7,0],c:[0,0],r:[.7,0],
  z:[-.63,-.57],d:[0,-.65],x:[.63,-.57]
};
export function goalValue([name],run){
  return name==="center"?run.center:name==="heat"?run.heat:name==="streak"?run.bestChain:name==="clean"?run.hits:Math.floor(run.energy);
}
export function goalMet(goal,run){
  const value=goalValue(goal,run);
  return goal[0]==="clean"?value<=goal[1]:value>=goal[1];
}
function tour(station,hour){
  // Use the same gate geometry on both dates for a fair weather comparison.
  const seed=station.id*71+hour*139;
  const r=random(seed);
  const letters=Object.keys(pattern);
  const path=["c","c","r","u"];
  const heat=[5],storm=[3],swing=[];
  for(let i=4;i<29;i++){
    const [x,y]=pattern[path.at(-1)];
    const options=letters.filter(k=>{
      const [x1,y1]=pattern[k],gap=Math.hypot(x1-x,y1-y);
      return gap>.28&&gap<=1.42;
    });
    path.push(options[Math.floor(r()*options.length)]);
    if(i%5===3)heat.push(i+1);
    if(i>5&&r()<.36)storm.push(i+1);
    if(i>7&&r()<.24)swing.push(i+1);
  }
  return {id:station.id,hour,zone:knownTerrain(station.id),title:station.name+" 자유 비행",
    tracks:[path.join("")],heat,storm,swing,goal:[["streak",7],["center",9],["clean",2],["heat",3]][seed%4]};
}
export function makeCourse(stations,route){
  const {index,id,hour}=route,station=stations.find(s=>s.id===id);
  const quick=index<0,paired=quick?missions.findIndex(m=>m.id===id&&m.hour===hour):index;
  const ref=paired>=0?missions[paired]:tour(station,hour);
  const {tracks,zone}=ref;
  const seed=id*231+hour*139;
  const weather=conditions(station,route),r=random(seed);
  const tier=paired>=0?paired:4,pressure=tier/11;
  const order=tracks.join("");
  const envelope=tier===0?.8:tier===1?.89:1;
  const rx=.359-.096*pressure,ry=.427-.104*pressure;
  const rings=[],hazards=[];
  const pace=17.8+3.4*pressure;
  let mark=68;
  const stationOffset=seed%3;
  for(let i=0;i<order.length;i++){
    const num=i+1,k=order[i],[x,y]=pattern[k];
    const heat=ref.heat.includes(num),swing=ref.swing.includes(num);
    const phase=r()*Math.PI*2;
    if(i){
      const prev=rings.at(-1);
      const diff=Math.hypot((x-prev.x)*1.05,y-prev.y);
      const space=33.7-9.6*pressure+(r()-.5)*3.6+Math.max(0,diff-.7)*12;
      mark+=space;
    }
    const scale=(i<2?1.17:i===order.length-1?1.25:1)*(heat?1.055:1);
    const ring={num,x:x*envelope,y:y*envelope,at:mark,rx:rx*scale,ry:ry*scale,heat,
      swing:swing?.135+pressure*.058:0,phase,vertical:(i+stationOffset)%2===0,omega:1.41+r()*.65};
    rings.push(ring);
    if(!ref.storm.includes(num))continue;
    // Hazards sit outside the target, never covering it, even for moving rings.
    const side=x<-.14?1:x>.14?-1:(r()>.5?1:-1);
    const vy=y>.3?-1:1;
    const horizontal=Math.abs(x)>=.3||Math.abs(y)<.1;
    const a=horizontal?limit(x+side*(.81+r()*.18),-.86,.86):x+side*.14;
    const b=horizontal?y*.82:limit(y+vy*.96,-.73,.73);
    const pulse=tier>=7&&i%3===1;
    hazards.push({num,at:mark,x:a,y:b,rx:.218,ry:.272,phase,vertical:horizontal,
      omega:1.93,swing:pulse?.14:0});
    if(tier>=7&&i%4===0){
      const tx=horizontal?x*.95:limit(x-side*.82,-.9,.9);
      const ty=horizontal?limit(y+vy*.91,-.77,.77):y*.74;
      hazards.push({num,at:mark,x:tx,y:ty,rx:.19,ry:.247,phase:phase+2,vertical:false,omega:1.97,swing:0});
    }
  }
  const need=Math.ceil(order.length*(tier<=1?.43:tier<=5?.49:.57));
  const gold=Math.ceil(order.length*.86);
  const aims=["고리 "+need+"개 통과 후 완주",goalLabel(ref.goal),"고리 "+gold+"개 통과"];
  const length=mark+39;
  const velocity=weather?pace*weather.velocity:0;
  return {id,hour,index,seed,route,station,weather,ref,zone,pressure,tier,paired,quick,pace,velocity,
    need,gold,length,aims,rings,hazards,title:quick?station.name+" 자유 비행":ref.title,
    duration:velocity?Math.round(length/velocity):0};
}
export function position(g,seconds){
  const a=g.swing*Math.sin(g.phase+seconds*g.omega);
  return [g.x+(g.vertical?0:a),g.y+(g.vertical?a:0)];
}
export function keyFor(course){
  const {id,hour,route}=course;
  return course.quick?"s."+id+"."+(route.day==="now"?26:25)+"."+hour:"m."+course.index;
}
