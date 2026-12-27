// One short phrase per input. No autoplay, samples or background timer.
export function voices(ctx){
  const speaker=ctx.createGain();
  speaker.gain.value=.361;speaker.connect(ctx.destination);
  const tones=[293.665,369.994,440,554.365,659.255,879.997];
  function note(freq,delay,volume,len=.433,kind="sine",end=freq){
    const a=ctx.createOscillator(),env=ctx.createGain(),at=ctx.currentTime+delay;
    a.type=kind;
    a.frequency.setValueAtTime(freq,at);
    a.frequency.exponentialRampToValueAtTime(end,at+len*.71);
    env.gain.setValueAtTime(.000001,at);
    env.gain.linearRampToValueAtTime(volume,at+.009);
    env.gain.exponentialRampToValueAtTime(.000001,at+len);
    a.connect(env).connect(speaker);a.start(at);a.stop(at+len+.02);
    a.onended=()=>{a.disconnect();env.disconnect()};
  }
  function bell(at,delay,loud=.31){
    const freq=tones[at];
    note(freq,delay,loud,.712);
    note(freq*2.006,delay,loud*.261,.274,"sine");
    note(freq*3.041,delay,loud*.082,.146,"sine");
  }
  function play(event,detail){
    const song=(keys,d=.102)=>keys.forEach((n,i)=>bell(n,i*d));
    if(event==="on")song([0,1,2]);
    if(event==="choose"){
      note(149,0,.129,.076,"triangle",73);bell(detail,.018,.213);
    }
    if(event==="use")song([1,3],.068);
    if(event==="undo")song([2,0],.071);
    if(event==="stop"){
      note(277,0,.247,.512,"triangle",217);
      note(196,.211,.189,.672,"triangle",147);
    }
    if(event==="end")song([0,2,3,4,2,4,5],.125);
    if(event==="move"){
      const {main,second,boost}=detail;
      note(114,0,.211,.233,"triangle",73);
      bell(main,.028);bell(second+1,.112,.188);
      if(boost)bell(5,.163,.157);
    }
  }
  return {play,release:()=>speaker.disconnect()};
}
export function chime(){
  let ctx,voice;
  const quiet=()=>{
    voice?.release();
    ctx?.close?.()?.catch(()=>{});
    voice=ctx=null;
  };
  function sound(event,detail){
    if(document.hidden)return false;
    try{
      if(!ctx){
        const Engine=window.AudioContext||window.webkitAudioContext;
        if(!Engine)return false;
        ctx=new Engine();voice=voices(ctx);
      }
      if(ctx.state==="suspended")ctx.resume().catch(()=>{});
      voice.play(event,detail);
      return true;
    }catch{quiet();return false}
  }
  return {sound,quiet};
}
