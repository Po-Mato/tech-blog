// Short mechanical clicks and focus confirmations. No microphone input.
export function shutter(){
  let ac=null,bus,noise,enabled=false;
  function wake(){
    if(!enabled)return false;
    try{
      if(!ac){
        const Context=window.AudioContext||window.webkitAudioContext;
        ac=new Context();
        bus=ac.createGain();bus.gain.value=.17;bus.connect(ac.destination);
        noise=ac.createBuffer(1,Math.ceil(ac.sampleRate*.12),ac.sampleRate);
        const data=noise.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      }
      if(ac.state==="suspended")ac.resume().catch(()=>{});
      return true;
    }catch{return false}
  }
  function play(kind){
    if(!wake())return;
    const t=ac.currentTime+.009;
    const ping=(start,pitch,duration,volume)=>{
      const sound=ac.createOscillator(),level=ac.createGain();
      sound.type="sine";sound.frequency.value=pitch;
      level.gain.setValueAtTime(.0001,start);level.gain.linearRampToValueAtTime(volume,start+.005);
      level.gain.exponentialRampToValueAtTime(.0001,start+duration);
      sound.connect(level);level.connect(bus);
      sound.start(start);sound.stop(start+duration+.015);
    };
    if(kind==="click"){
      for(let i=0;i<2;i++){
        const key=ac.createBufferSource(),tone=ac.createBiquadFilter(),level=ac.createGain();
        key.buffer=noise;tone.type="bandpass";tone.Q.value=1.26;tone.frequency.value=i?1280:2460;
        const start=t+.08*i;
        level.gain.setValueAtTime(1.33,start);level.gain.exponentialRampToValueAtTime(.0001,start+.078);
        key.connect(tone);tone.connect(level);level.connect(bus);key.start(start);key.stop(start+.089);
        ping(start,i?163:266,.083,.51);
      }
    }else if(kind==="focus"){
      ping(t,783.99,.155,.48);ping(t+.068,1046.5,.163,.35);
    }else{
      ping(t,622.25,.28,.4);ping(t+.077,783.99,.23,.4);ping(t+.154,1046.5,.39,.38);
    }
  }
  function enable(on){
    enabled=on;
    if(on&&!wake())enabled=false;
    if(!on&&ac)ac.suspend().catch(()=>{});
    if(enabled)play("focus");
    return enabled;
  }
  function close(){
    if(ac)ac.close().catch(()=>{});
    ac=noise=bus=null;
  }
  return {play,enable,close};
}
