// Ports, clockwise around a jack. A signal passes only when the two ends meet.
export const dirs=[1,2,4,8];
export const rotate=(mask,turns=1)=>{
 const n=(turns%4+4)%4;
 return ((mask<<n)|(mask>>(4-n)))&15;
};
export const period=m=>m===15?1:m===5||m===10?2:4;
export const terminal=m=>dirs.includes(m);
export function neighbors(i,w,size){
 return [i<w?-1:i-w,i%w===w-1?-1:i+1,i>=size-w?-1:i+w,i%w?i-1:-1];
}
export function light(p,tiles){
 const lit=new Set([p.root]),q=[p.root],distance=Array(tiles.length).fill(-1);
 distance[p.root]=0;
 for(let head=0;head<q.length;head++){
   const i=q[head];
   neighbors(i,p.w,tiles.length).forEach((j,d)=>{
     if(j<0||lit.has(j)||!(tiles[i]&dirs[d])||!(tiles[j]&dirs[(d+2)%4]))return;
     q.push(j);lit.add(j);distance[j]=distance[i]+1;
   });
 }
 const ends=p.ends.filter(i=>lit.has(i));
 return {lit,ends,distance,done:lit.size===tiles.length};
}
export function decode([w,root,wires,pairs,scramble],id){
 const goal=Array.from(wires,c=>parseInt(c,16));
 const ends=goal.flatMap((m,i)=>terminal(m)&&i!==root?[i]:[]);
 const linked=goal.map(()=>-1);
 for(const [a,b] of pairs){linked[a]=b;linked[b]=a;}
 const p={id,w,h:goal.length/w,root,goal,pairs,linked,ends,opposite:id>=18};
 const board=goal.slice();
 for(let i=0;i<scramble.length;i++){
   for(let n=Number(scramble[i]);n>0;n--)turn(p,board,i,-1);
 }
 p.initial=board;p.par=distanceToGoal(p,board).length;
 return p;
}
export function turn(p,tiles,i,dir=1){
 if(!Number.isInteger(i)||i<0||i>=tiles.length||i===p.root||tiles[i]===15)return false;
 const j=p.linked[i];
 tiles[i]=rotate(tiles[i],dir);
 if(j!==-1)tiles[j]=rotate(tiles[j],p.opposite?-dir:dir);
 return true;
}
// Disjoint gears make the global minimum the sum of each control's minimum.
// A counter-rotating pair lets either member be the clockwise control.
export function distanceToGoal(p,tiles){
 const moves=[];
 for(let i=0;i<tiles.length;i++){
   const j=p.linked[i];
   if(j!==-1&&j<i)continue;
   const loop=Math.max(period(tiles[i]),j===-1?1:period(tiles[j]));
   let n=0;
   while(n<loop&&(rotate(tiles[i],n)!==p.goal[i]||
     j>=0&&rotate(tiles[j],p.opposite?-n:n)!==p.goal[j]))n++;
   if(n===loop)throw new Error("회선 배치가 맞지 않습니다.");
   const reverse=p.opposite&&j>=0&&loop-n<n;
   moves.push(...Array(reverse?loop-n:n).fill(reverse?j:i));
 }
 return moves;
}
export function nextLamp(p,tiles){
 const steps=distanceToGoal(p,tiles);
 if(!steps.length)return -1;
 const now=light(p,tiles);
 // Prefer a repair on the frontier, then the shortest route from the source.
 const d=light(p,p.goal).distance;
 const cost=i=>d[i]+(now.lit.has(i)?0:100);
 return steps.sort((a,b)=>cost(a)-cost(b))[0];
}
export const digits=i=>i.toString(36);
export function makeState(p){
 return {tiles:p.initial.slice(),moves:0,hints:0,undos:"",angles:p.initial.map(()=>0)};
}
export function tap(p,state,i,undo=false){
 if(undo){
   if(!state.undos)return false;
   i=parseInt(state.undos.at(-1),36);
 }else if(light(p,state.tiles).done)return false;
 const delta=undo?-1:1;
 if(!turn(p,state.tiles,i,delta))return false;
 const j=p.linked[i];state.angles[i]+=delta;
 if(j>=0)state.angles[j]+=p.opposite?-delta:delta;
 state.moves+=delta;
 state.undos=undo?state.undos.slice(0,-1):(state.undos+digits(i)).slice(-256);
 return true;
}
export function saveRun(p,state){
 return {p:p.id,t:state.tiles.map(m=>m.toString(16)).join(""),n:state.moves,u:state.undos,h:state.hints};
}
export function resume(p,data){
 const fresh=makeState(p);
 if(!data||data.p!==p.id||typeof data.t!=="string"||data.t.length!==p.goal.length||
   !/^[1-9a-f]+$/.test(data.t)||!Number.isSafeInteger(data.n)||data.n<0||data.n>999999||
   typeof data.u!=="string"||!/^[0-9a-z]{0,256}$/.test(data.u)||data.u.length>data.n||
   !Number.isSafeInteger(data.h)||data.h<0||data.h>999999)return fresh;
 const tiles=Array.from(data.t,c=>parseInt(c,16));
 if(tiles[p.root]!==p.goal[p.root])return fresh;
 try{distanceToGoal(p,tiles);}catch{return fresh;}
 const copy=tiles.slice();
 for(let i=data.u.length-1;i>=0;i--)if(!turn(p,copy,parseInt(data.u[i],36),-1))return fresh;
 const gap=data.n-data.u.length-distanceToGoal({...p,goal:copy},p.initial).length;
 if(gap<0||gap%2!==0)return fresh;
 const angles=tiles.map((m,i)=>[0,1,2,3].find(n=>rotate(p.initial[i],n)===m));
 return {tiles,angles,moves:data.n,undos:data.u,hints:data.h};
}
export function medal(p,state){
 if(!light(p,state.tiles).done)return 0;
 return state.hints?1:state.moves===p.par?3:2;
}
export const codeFor=id=>"switch/"+String(id+1).padStart(2,"0");
export function readCode(s){
 const m=/^switch\/(0[1-9]|1\d|2[0-7])$/.exec(s);
 return m?Number(m[1])-1:null;
}
