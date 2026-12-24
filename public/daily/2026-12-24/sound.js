// A short original music-box phrase. Sound is opt-in and synthesized on device.
const phrase=[
  [74,2],[78,1],[81,3],[83,1],[81,1],[78,2],[76,2],
  [74,3],[71,1],[69,2],[73,2],[76,2],[78,2],
  [79,2],[83,1],[86,3],[85,1],[83,1],[81,2],[78,2],
  [76,2],[73,1],[69,2],[71,1],[74,5],[0,1]
];
const bass=[50,57,55,57,47,54,52,57,55,62,50,54,52,57,50,57];
export function music(button,notify){
  let ctx,timer,next=0,active=false;
  function bell(note,start,volume,life){
    for(const [ratio,weight] of [[1,1],[2.003,.21],[3.98,.051]]){
      const tone=ctx.createOscillator(),amp=ctx.createGain();
      tone.frequency.value=440*2**((note-69)/12)*ratio;
      amp.gain.setValueAtTime(.00001,start);
      amp.gain.exponentialRampToValueAtTime(volume*weight,start+.012);
      amp.gain.exponentialRampToValueAtTime(.00001,start+life/Math.sqrt(ratio));
      tone.connect(amp).connect(ctx.destination);
      tone.start(start);tone.stop(start+life+.03);
    }
  }
  function play(){
    if(!active||document.hidden||ctx.state!=="running")return;
    if(ctx.currentTime+.6<next)return;
    next=Math.max(ctx.currentTime+.06,next);
    const beat=.257;
    bass.forEach((note,i)=>bell(note,next+i*beat*3,.034,2.3));
    for(const [note,duration] of phrase){
      if(note)bell(note,next,.048,1.83);
      next+=beat*duration;
    }
  }
  function paint(){
    button.setAttribute("aria-pressed",String(active));
    button.querySelector("span").textContent=active?"음악 끄기":"음악 켜기";
  }
  function stop(){
    clearInterval(timer);
    active=false;paint();
    if(ctx)ctx.close().catch(()=>{});
    ctx=null;
  }
  function fail(){stop();notify("이 브라우저에서는 음악을 재생할 수 없어요.")}
  button.addEventListener("click",async()=>{
    if(active){stop();return}
    try{
      const Context=window.AudioContext||window.webkitAudioContext;
      const source=ctx=new Context();
      active=true;next=0;paint();
      await source.resume();
      if(ctx!==source)return;
      play();timer=setInterval(play,300);
    }catch{fail()}
  });
  document.addEventListener("visibilitychange",()=>{
    if(active)(document.hidden?ctx.suspend():ctx.resume()).catch(fail);
  });
  window.addEventListener("pagehide",stop);
  return ()=>{if(active&&ctx.state==="running")bell(90,ctx.currentTime+.02,.02,.9)};
}
