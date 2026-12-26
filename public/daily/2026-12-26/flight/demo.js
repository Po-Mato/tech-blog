import {routeHash,parseRoute,conditions} from "./missions.js";
import {begin,aimForNext} from "./simulation.js?v=5";
import {tape} from "./tape.js";
import {limit,lerp} from "../paint.js";

export function demoHash(route){
  return routeHash(route).replace(/^#flight\/(?:s|m)\//,"#flight/demo/");
}
export function demoRoute(hash,stations){
  if(!hash.startsWith("#flight/demo/"))return null;
  const target=hash.slice("#flight/demo/".length);
  const route=parseRoute("#flight/"+(target.includes("/")?"s/":"m/")+target,stations);
  if(hash!==demoHash(route))return null;
  const station=stations.find(s=>s.id===route.id);
  return conditions(station,route)?route:null;
}
// An independent sample controller, not a stored player result. The sample
// follows the planned ring positions with a short response and smooth steering.
export function demonstrate(course){
  const run=begin(course),recording=tape();
  let last=-1,previous={x:0,y:0},target=previous,since=0;
  while(run.status==="flying"){
    if(run.next!==last){
      previous=target;last=run.next;since=run.elapsed;
      target=aimForNext(run);
    }
    const a=limit((run.elapsed-since-.1)/.37);
    const t=a*a*(3-2*a);
    const x=lerp(previous.x,target.x,t),y=lerp(previous.y,target.y,t);
    recording.step(run,{aim:{x,y}},1/60);
    run.signals.length=0;
  }
  run.demo=true;
  return {run,recording};
}
