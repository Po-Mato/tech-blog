import {address,challenge,both,maxTicks} from "./routes.js";
import {spot,start,throwAt,tally,lead} from "./score.js";

const names={solo:["나"],duel:["나","친구"],local:["A","B"]};
const safeMode=m=>Number.isInteger(m)&&m>=0&&m<3;

export function session(course,friend=null){
  const slots=course.legs.length*both;
  const route=address(course.tag);
  const incoming=friend&&challenge(course,friend);
  if(friend&&!incoming)throw Error("Incomplete delivery record");
  let kind,team,books,turn,phase,aim,index,review,card;
  function reset(type){
    if(!Object.hasOwn(names,type)||type==="duel"&&!incoming)return false;
    kind=type;team=names[kind];turn=card=index=0;
    books=team.map((_,i)=>tally(course,i&&kind==="duel"?friend:[]));
    phase="aim";review=null;aim=start(course.legs[0]);return true;
  }
  reset(incoming?"duel":"solo");
  const fresh=()=>phase==="aim"&&turn===0&&index===0;
  const leg=()=>course.legs[Math.floor(index/both)];
  const link=i=>{
    const book=books[i];
    if(!book?.done)return null;
    return challenge(course,book.throws.map(s=>s.input));
  };
  const hash=()=>phase==="end"||review?.from==="end"?link(card):
    kind==="duel"?incoming:route;
  function place(x,z){
    if(phase!=="aim")return false;
    const next=spot(x,z,aim.mode);
    if(!next||next.x===aim.x&&next.z===aim.z)return false;
    aim=next;return true;
  }
  function move(dx,dz){
    // Arrow steps should stop at the circle, not slide along its edge.
    const x=aim.x+dx,z=aim.z+dz;
    if(x*x+z*z>maxTicks**2)return false;
    return place(x,z);
  }
  function mode(m){
    if(phase!=="aim"||!safeMode(m))return false;
    aim={...aim,mode:m};return true;
  }
  function recall(){
    if(phase!=="aim")return false;
    aim=start(leg(),aim.mode);return true;
  }
  function release(){
    if(phase!=="aim")return false;
    phase="flight";return true;
  }
  function arrive(){
    if(phase!=="flight")return false;
    const inputs=books[turn].throws.map(s=>s.input);
    books[turn]=tally(course,[...inputs,aim]);
    phase="landed";return true;
  }
  function proceed(){
    if(phase!=="landed")return false;
    if(index+1<slots){
      index++;phase="aim";
      if(index%both===0)aim=start(leg());
    }else if(kind==="local"&&turn===0){
      phase="pass";turn=1;index=0;aim=start(leg());
    }else{
      phase="end";card=kind==="local"&&lead(books[0],books[1])<0?1:0;
    }
    return true;
  }
  function receive(){
    if(phase!=="pass")return false;
    phase="aim";return true;
  }
  function choose(i){
    if(phase!=="end"||!Number.isInteger(i)||!link(i))return false;
    card=i;return true;
  }
  function inspect(i,n){
    if(!Number.isInteger(i)||!Number.isInteger(n)||n<0||n>=slots||!books[i]?.done)return false;
    if(!review){
      if(phase!=="end"&&!(kind==="duel"&&fresh()&&i===1))return false;
      review={from:phase,turn,index,aim};
    }
    turn=i;index=n;aim=books[i].throws[n].input;phase="review";return true;
  }
  function back(){
    if(!review)return false;
    ({turn,index,aim,from:phase}=review);review=null;return true;
  }
  function stats(){
    const current=books[turn],prior=index%both?current.throws[index-1]:null;
    const shown=phase==="landed"||phase==="review";
    const drop=shown?current.throws[index]:throwAt(leg(),aim);
    return {course,kind,phase,team,books,turn,current,card,aim,leg:leg(),prior,index,
      fresh:fresh(),slots,round:Math.floor(index/both),attempt:index%both,drop,
      last:index+1===slots,free:phase==="aim",shown,origin:review?.from,
      outcome:books.length===2?lead(books[0],books[1]):null};
  }
  return {stats,reset,hash,place,move,mode,recall,release,arrive,proceed,receive,choose,inspect,back};
}
