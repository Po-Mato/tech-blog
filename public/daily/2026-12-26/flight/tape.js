import {begin,pulse,stepFrame} from "./simulation.js?v=5";

// The last flight exists only in memory. Save simulation commands, never raw DOM events.
export function tape(){
  const frames=[];
  let triggers=0;
  function focus(run){
    triggers++;
    return pulse(run);
  }
  function step(run,input,seconds){
    const point=input.aim||input,dt=Math.min(seconds,.09);
    if(dt>.000001||triggers){
      frames.push({dt,aim:!!input.aim,x:point.x||0,y:point.y||0,focus:triggers});
      triggers=0;
    }
    stepFrame(run,input,dt);
  }
  return {focus,step,frames};
}

// Replay the exact step sizes, including irregular frames, charging and focus presses.
// An alternative with more distance left at the last command is never flown on autopilot.
export function reproduce(course,practice,frames,observe,until=Infinity){
  const run=begin(course,{practice});
  observe(run,[]);
  for(const frame of frames){
    for(let n=0;n<frame.focus;n++)pulse(run);
    const {x,y,aim,dt}=frame;
    stepFrame(run,aim?{aim:{x,y}}:{x,y},Math.min(dt,until-run.elapsed));
    observe(run,run.signals.splice(0));
    if(run.status!=="flying"||run.elapsed>=until-1e-6)break;
  }
  return run;
}
