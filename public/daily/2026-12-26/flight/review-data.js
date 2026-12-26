import {conditions} from "./missions.js";
import {reproduce} from "./tape.js";
import {dayTitle} from "../model.js";
import {limit,lerp} from "../paint.js";

// Use the same terrain, course, geometry, rules, input times and difficulty.
// A missing record never falls back to an adjacent hour or a wind of zero.
export function scenarios(course){
  const {weather:w,station,route,pace}=course;
  const day=route.day==="now"?"prev":"now";
  const scenarios=[{id:"own",title:dayTitle(route.day)+" 내 비행",course}];
  function add(id,title,route,weather){
    const velocity=pace*weather.velocity;
    scenarios.push({id,title,course:{...course,route,weather,velocity,duration:Math.round(course.length/velocity)}});
  }
  const other={...route,day,index:-1};
  const alt=conditions(station,other);
  if(alt)add("other",dayTitle(day)+" 가정",other,alt);
  // Zero wind uses the original air temperature. No invented observation.
  add("still","무풍 가정",route,{air:w.air,feel:null,dir:16,speed:0,cross:0,along:0,
    drift:0,velocity:1,chill:w.chill,desc:"바람이 없다고 가정"});
  return scenarios;
}

function snapshot(r){
  const {time,elapsed,distance,x,y,vx,vy,bank,pitch,wind,next,threat,energy,boost,
    guard,freeze,flash,combo,chain,hits,caught,center,score,focus,practice,status}=r;
  return {time,elapsed,distance,x,y,vx,vy,bank,pitch,wind,next,threat,energy,boost,
    guard,freeze,flash,combo,chain,hits,caught,center,score,focus,practice,status};
}
function calculate(scenario,real,frames){
  const {course}=scenario;
  const samples=[],events=[],gates=[],hazards=[];
  function observe(r,signals){
    if(!samples.length||signals.length||r.elapsed-samples.at(-1).elapsed>=1/55||r.status!=="flying"){
      samples.push(snapshot(r));
    }
    for(const e of signals){
      if(e.type==="pulse"||e.type==="ready"||e.type==="restore")continue;
      const event={...e,elapsed:r.elapsed};
      events.push(event);
      if(e.type==="miss"||e.type==="gate")gates.push(event);
      else hazards.push(event);
    }
  }
  const final=reproduce(course,real.practice,frames,observe,scenario.id==="own"?Infinity:real.elapsed);
  if(samples.at(-1).elapsed!==final.elapsed)samples.push(snapshot(final));
  return {...scenario,samples,events,gates,hazards,duration:final.elapsed,
    result:snapshot(final),uses:final.uses,bestChain:final.bestChain,heat:final.heat,rescues:final.rescues};
}
export function analyze(real,frames){
  const tracks=scenarios(real.course).map(s=>calculate(s,real,frames));
  const own=tracks[0],expected=snapshot(real);
  if(real.demo){own.title=dayTitle(real.course.route.day)+" 시범";own.demo=true}
  for(const name of Object.keys(expected)){
    if(own.result[name]!==expected[name])throw Error("Flight reconstruction mismatch: "+name);
  }
  if(own.gates.some((g,i)=>outcome(g)!==real.results[i])||own.gates.length!==real.results.length){
    throw Error("Flight gate mismatch");
  }
  // Headline figures use the exact simulation step at the common cutoff,
  // including the case when a gate was crossed within the final display frame.
  for(const test of tracks.slice(1)){
    const duration=Math.min(own.duration,test.duration);
    const take=t=>t.duration===duration?t.result:snapshot(reproduce(t.course,real.practice,frames,()=>{},duration));
    test.cut={duration,a:{...take(own),course:own.course},b:{...take(test),course:test.course}};
  }
  return tracks;
}
export function outcome(g){
  return !g?null:g.type==="miss"?0:g.centered?2:1;
}
// Last sample at or before the selected instant. Never award a gate early.
function before(items,at){
  let a=0,b=items.length;
  while(a<b){
    const mid=(a+b)>>>1;
    if(items[mid].elapsed<=at)a=mid+1;
    else b=mid;
  }
  return a-1;
}
const motion=["time","distance","x","y","vx","vy","bank","pitch","wind"];
export function frameAt(track,t){
  const {samples,course,duration}=track;
  const at=limit(t,0,duration),i=Math.max(0,before(samples,at));
  const a=samples[i],b=samples[i+1],frame={...a,course,elapsed:at};
  if(!b||b.elapsed===a.elapsed)return frame;
  const fraction=(at-a.elapsed)/(b.elapsed-a.elapsed);
  for(const key of motion)frame[key]=lerp(a[key],b[key],fraction);
  if(a.next===b.next&&a.threat===b.threat)frame.energy=lerp(a.energy,b.energy,fraction);
  return frame;
}
export function latest(track,t){
  return track.gates[before(track.gates,t)]||null;
}
export function notable(track,t){
  const i=before(track.events,t),items=[];
  for(let j=i;j>=0&&t-track.events[j].elapsed<=.86;j--)items.unshift(track.events[j]);
  return items;
}
export function jump(track,t,direction){
  const list=track.gates;
  if(direction<0){
    const gate=list[before(list,t-.085)];
    return gate?gate.elapsed:0;
  }
  return list[before(list,t+.085)+1]?.elapsed??track.duration;
}
export function difficulties(track){
  return track.events.filter(g=>g.type==="miss"||g.type==="hit");
}
export function contrast(own,other){
  const duration=Math.min(own.duration,other.duration);
  const {a,b}=other.cut??{a:frameAt(own,duration),b:frameAt(other,duration)};
  let first=null,quality=null,different=0;
  for(let i=0;i<Math.min(a.next,b.next);i++){
    const x=own.gates[i],y=other.gates[i];
    if(!x||!y||outcome(x)===outcome(y))continue;
    different++;
    const pair={x,y,start:Math.max(0,Math.min(x.at,y.at)-1.75)};
    if(!(outcome(x)&&outcome(y)))first??=pair;
    quality??=pair;
  }
  return {a,b,duration,different,first:first||quality};
}
export function correction(g){
  if(!g)return "";
  if(g.type==="hit")return "번개 버튼으로 집중하면 충돌을 한 번 막을 수 있어요.";
  const dx=Math.abs(g.u),dy=Math.abs(g.v);
  const side=g.u>0?"왼쪽":"오른쪽";
  const above=g.v>0?"아래":"위";
  const direction=dx<dy*.53?above:dy<dx*.53?side:side+" "+above;
  return "고리 중심을 향해 조금 더 "+direction+(direction.endsWith("쪽")?"으로":"로")+" 움직여 보세요.";
}
