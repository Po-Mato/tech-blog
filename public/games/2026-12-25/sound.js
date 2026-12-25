// Quiet, short web audio effects, only after the user's first interaction.
export function kitchen(button){
  const Context=window.AudioContext||window.webkitAudioContext;
  let audio,enabled=true;
  if(!Context)button.hidden=true;
  const sync=()=>{
    button.setAttribute("aria-pressed",String(enabled));
    button.title=enabled?"효과음 끄기":"효과음 켜기";
    button.querySelector("use").setAttribute("href",enabled?"#i-volume":"#i-mute");
  };
  function unlock(){
    if(!enabled||!Context)return;
    try{
      if(!audio)audio=new Context();
      if(audio.state==="suspended")audio.resume().catch(()=>{});
    }catch{enabled=false;button.hidden=true}
  }
  function play(which,level=0){
    if(!audio||!enabled)return;
    const chord=[523.25,587.33,659.25,783.99,880,1046.5];
    const sounds={start:[523,659,784],land:[254,381],tap:[315],miss:[370,311,220,146],
      goal:[523,659,784,1046,988,1046,1319],bonus:[659,784,1046,1319],
      perfect:[chord[level%chord.length],chord[level%chord.length]*1.5]};
    sounds[which].forEach((freq,i)=>{
      const t=audio.currentTime+i*(which==="goal"?.11:.067);
      const duration=which==="tap"?.085:which==="miss"?.3:.23;
      const osc=audio.createOscillator(),env=audio.createGain();
      osc.type=which==="miss"?"triangle":"sine";
      osc.frequency.setValueAtTime(freq,t);
      osc.frequency.exponentialRampToValueAtTime(freq*(which==="miss"?.67:which==="land"?.75:1.016),t+duration);
      env.gain.setValueAtTime(.0001,t);
      env.gain.exponentialRampToValueAtTime(.083,t+.008);
      env.gain.exponentialRampToValueAtTime(.0001,t+duration);
      osc.connect(env).connect(audio.destination);
      osc.start(t);osc.stop(t+duration+.01);
    });
  }
  button.addEventListener("click",()=>{
    enabled=!enabled;sync();
    if(enabled){unlock();play("perfect",2)}
    else if(audio)audio.suspend().catch(()=>{});
  });
  sync();
  return {unlock,play};
}
