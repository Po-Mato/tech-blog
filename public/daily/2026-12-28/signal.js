// The switchboard is quiet until the reader explicitly turns sound on.
// All tones are generated here. There are no sample downloads or microphones.
export function sound(ctx,kind,step=0){
 const t=ctx.currentTime+.012;
 const notes=kind==="finish"?[[0,392,.31],[.115,493.88,.32],[.23,587.33,.32],[.39,783.99,.62]]:
   kind==="lamp"?[[0,392*Math.pow(2,[0,2,4,7,9,12][step%6]/12),.32]]:
   kind==="hint"?[[0,523,.13],[.09,659,.2]]:[[0,kind==="back"?310:454,.061]];
 const nodes=[];
 for(const [delay,hz,length] of notes){
   for(const [harmonic,amp] of [[1,.085],[2.003,.038],[3.994,.012]]){
    const o=ctx.createOscillator(),g=ctx.createGain(),at=t+delay;
    o.type="sine";o.frequency.setValueAtTime(hz*harmonic,at);
    g.gain.setValueAtTime(.00001,at);
    g.gain.exponentialRampToValueAtTime(amp,at+.005);
    g.gain.exponentialRampToValueAtTime(.00001,at+length/(harmonic>1?1.55:1));
    o.connect(g);g.connect(ctx.destination);
    o.onended=()=>{o.disconnect();g.disconnect();};
    o.start(at);o.stop(at+length+.012);nodes.push(o);
   }
 }
 return nodes;
}
export function instrument(){
 let ctx=null,playing=false;
 const tones=new Set();
 function quiet(){
   for(const n of tones)try{n.stop();}catch{}
   tones.clear();
 }
 function note(kind,step){
  if(!playing||!ctx||document.hidden)return;
  try{
    if(tones.size>18)quiet();
    if(ctx.state==="suspended")ctx.resume().catch(()=>{});
    for(const o of sound(ctx,kind,step)){
      tones.add(o);o.addEventListener("ended",()=>tones.delete(o),{once:true});
    }
  }catch{playing=false;}
 }
 async function toggle(){
   if(playing){playing=false;quiet();return false;}
   try{
    const Context=window.AudioContext||window.webkitAudioContext;
    ctx??=new Context();
    await ctx.resume();
    if(!ctx||ctx.state!=="running")return null;
    playing=true;note("lamp",0);return true;
   }catch{return null;}
 }
 function close(){playing=false;quiet();if(ctx)ctx.close().catch(()=>{});ctx=null;}
 return {toggle,note,quiet,close,get on(){return playing;}};
}
