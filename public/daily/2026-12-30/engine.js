import {clamp,LANE} from "./track.js";

export const TICK=1/120;
export const LAP=12;
export const fmtTime=s=>{
  const tenths=Math.floor(s*100+1e-6);
  const d=n=>String(n).padStart(2,"0");
  return d(Math.floor(tenths/6000))+":"+d(Math.floor(tenths/100)%60)+"."+d(tenths%100);
};
export function start(track){
  return {track,steps:0,lane:0,x:0,vx:0,s:0,speed:5,energy:35,brake:false,
    boosting:false,empty:false,until:0,boostTime:0,flash:0,combo:0,chain:0,hits:0,
    clears:0,gateLog:[],passed:0,objects:0,notice:"",kind:"",done:false,trace:[[0,0]],top:0,
    event:0,elapsed:0,lastMark:0};
}
export function steer(state,dir){
  state.lane=clamp(state.lane+Math.sign(dir),-1,1);
}
function flash(s,kind,notice) {
  s.kind=kind;s.notice=notice;s.flash=.79;s.event++;
}
function testObjects(s) {
  const {gates,hazards}=s.track;
  while(s.passed<gates.length&&s.s>=gates[s.passed].at){
    const gate=gates[s.passed++];
    const success=Math.abs(gate.lane*LANE-s.x)<1.54;
    s.gateLog.push(success);
    if(success){
      s.combo++;s.clears++;s.chain=Math.max(s.chain,s.combo);
      s.energy=Math.min(100,s.energy+16+Math.min(6,s.combo));
      s.speed+=Math.min(4,1+s.combo*.52);
      flash(s,"hit",s.combo===1?"게이트 통과":s.combo+" 연속!");
    }else{
      s.combo=0;flash(s,"miss","다음 게이트로");
    }
  }
  while(s.objects<hazards.length&&s.s>=hazards[s.objects].at){
    const obj=hazards[s.objects++];
    if(Math.abs(obj.lane*LANE-s.x)<1.53){
      s.speed*=.54;s.energy=Math.max(0,s.energy-12);
      s.hits++;s.combo=0;s.until=s.elapsed+.4;s.boosting=false;
      flash(s,"bump","감속");
    }
  }
}
// Fixed time step. Long pauses are handled by the UI, never fast-forwarded.
export function tick(s,input){
  if(s.done)return;
  const dt=TICK,{track}=s,pro=track.mode==="pro";
  s.elapsed=(++s.steps)*dt;
  s.flash=Math.max(0,s.flash-dt);
  const bend=track.bend(s.s);
  s.brake=!!input.brake;
  if(!input.boost||s.energy>=18)s.empty=false;
  s.boosting=!!input.boost&&!s.brake&&s.energy>0&&!s.empty&&s.until<=s.elapsed;
  if(s.boosting){
    s.energy=Math.max(0,s.energy-dt*26);s.boostTime+=dt;
    if(!s.energy)s.empty=true;
  }
  const cruise=pro?54:42,maximum=pro?76:64;
  const drag=Math.abs(bend)*s.speed*s.speed;
  const target=s.brake?cruise*.51:(s.boosting?maximum:cruise)-drag*(pro?.75:.50);
  const gain=s.brake?3.7:s.boosting?2.5:1.22;
  const accel=clamp((target-s.speed)*gain,-38,s.boosting?24:16);
  s.speed=clamp(s.speed+accel*dt,4,maximum+2);
  s.top=Math.max(s.top,s.speed);
  // A damped lateral spring steers toward the chosen lane. Cornering load peaks at speed.
  const pull=bend*s.speed*s.speed*(pro?14:8);
  const force=109*(s.lane*LANE-s.x)-18.5*s.vx-pull;
  s.vx=clamp(s.vx+force*dt,-18,18);
  s.x=clamp(s.x+dt*s.vx,-4.55,4.55);
  s.s=Math.min(track.length,s.s+s.speed*dt);
  testObjects(s);
  if(s.steps%LAP===0||s.s===track.length)s.trace.push([Math.round(s.s*10),Math.round(s.x*100)]);
  if(s.s===track.length){s.done=true;s.boosting=false}
}
export function ghostAt(trace,elapsed){
  if(!trace)return null;
  const n=elapsed/(TICK*LAP), idx=Math.floor(n), a=trace[idx],b=trace[idx+1];
  if(!a||!b)return null;
  const t=n-idx;
  return {s:(a[0]*(1-t)+b[0]*t)/10,x:(a[1]*(1-t)+b[1]*t)/100};
}
export function result(s) {
  const total=s.track.gates.length;
  const score=s.clears/total;
  const grade=score===1&&!s.hits?"S":score>=.8&&s.hits<=1?"A":score>=.55?"B":"C";
  return {seconds:s.elapsed,grade,clears:s.clears,total,hits:s.hits,
    top:Math.round(s.top*3.6),chain:s.chain,boost:Math.round(s.boostTime*10)/10};
}
