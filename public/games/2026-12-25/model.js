export const WIDTH=226,HEIGHT=46,TARGET=25,RESTORE=48;
export const DAYS="2026-12-25";
export const CANONICAL="https://po-mato.github.io/games/2026-12-25/";
export const STORAGE="berryTower.v1.highest";
export const clamp=(value,lo,hi)=>Math.max(lo,Math.min(hi,value));
export const title="딸기 한 층 더!";
export function begin(){
  return {count:0,x:0,w:WIDTH,combo:0,perfect:0,bestCombo:0,stack:[]};
}
export function flavor(level){return [0,1,0,2,1,2][level%6]}
export function pace(count){
  return Math.min(352,130+count*8.6);
}
export function tolerance(state){
  return Math.min(Math.max(10.5,18-state.count*.35),state.w*.35);
}
// Signed displacement from the top layer. The triangular motion never teleports.
export function offset(state,elapsed){
  const edge=196-state.w*.5;
  const distance=pace(state.count)*Math.max(0,elapsed);
  const direction=state.count%2?1:-1;
  return direction*(Math.abs(distance%(edge*4)-edge*2)-edge);
}
export function plan(state,shift){
  if(!Number.isFinite(shift))throw TypeError("Expected a finite displacement");
  const exact=Math.abs(shift)<=tolerance(state);
  const delta=exact?0:shift;
  const overlap=state.w-Math.abs(delta);
  const drop={x:state.x+delta,w:state.w,flavor:flavor(state.count)};
  if(overlap<=0)return {miss:true,exact:false,drop,shift};
  const combo=exact?state.combo+1:0;
  const boost=combo>0&&combo%3===0;
  const width=clamp(overlap+(boost?RESTORE:0),16,WIDTH);
  const layer={x:state.x+delta*.5,w:width,flavor:drop.flavor};
  const scrap=exact?null:{x:layer.x+Math.sign(delta)*state.w*.5,w:Math.abs(delta),flavor:drop.flavor};
  const next={count:state.count+1,x:layer.x,w:width,combo,perfect:state.perfect+Number(exact),
    bestCombo:Math.max(state.bestCombo,combo),stack:[...state.stack.slice(-24),layer]};
  return {exact,boost,drop,scrap,shift,next,layer,goal:next.count===TARGET};
}
export function rank(n){
  if(n>=50)return "전설의 파티시에";
  if(n>=25)return "딸기 케이크 장인";
  if(n>=15)return "크림의 달인";
  if(n>=10)return "베테랑 제빵사";
  if(n>=5)return "떠오르는 제빵사";
  return "새내기 제빵사";
}
export function getBest(store){
  try{
    const n=Number(store.getItem(STORAGE));
    return Number.isSafeInteger(n)&&n>0?n:0;
  }catch{return 0}
}
export function remember(store,before,count){
  const result=Math.max(getBest(store),before,count);
  if(result>before)try{store.setItem(STORAGE,String(result))}catch{/* Session high still works. */}
  return result;
}
