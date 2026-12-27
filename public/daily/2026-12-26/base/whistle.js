import {limit,random} from "../paint.js";

// Original Web Audio voices. The rail joints come from wheel travel, so
// stopping the model also stops the sleepers, including on a slow device.
export function instruments(ctx){
  const out=ctx.createGain();
  out.gain.value=.46;
  const limiter=ctx.createDynamicsCompressor();
  limiter.threshold.value=-12;limiter.ratio.value=7;
  out.connect(limiter).connect(ctx.destination);
  const breeze=ctx.createBufferSource(),duration=ctx.sampleRate*3;
  const wind=ctx.createGain(),filter=ctx.createBiquadFilter();
  const buffer=ctx.createBuffer(1,duration,ctx.sampleRate);
  const noise=random(1245);
  const values=buffer.getChannelData(0);
  for(let i=0;i<duration;i++)values[i]=noise()*2-1;
  filter.type="bandpass";filter.Q.value=1.17;filter.frequency.value=260;
  wind.gain.value=0;
  breeze.buffer=buffer;breeze.loop=true;
  breeze.connect(filter).connect(wind).connect(out);breeze.start();
  const glide=(param,value,t=.06)=>param.setTargetAtTime(value,ctx.currentTime,t);
  function tone(freq,delay,length,amount,voice="sine",end=freq,attack=.011){
    const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay;
    o.type=voice;
    o.frequency.setValueAtTime(freq,t);
    o.frequency.exponentialRampToValueAtTime(end,t+length*.83);
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(amount,t+attack);
    g.gain.exponentialRampToValueAtTime(.00001,t+length);
    o.connect(g).connect(out);o.start(t);o.stop(t+length+.04);
    o.onended=()=>{o.disconnect();g.disconnect()};
  }
  function bell(root,d=0,amplitude=.14){
    tone(root,d,.87,amplitude);
    tone(root*2.01,d,.34,amplitude*.29);
    tone(root*3.98,d,.18,amplitude*.056);
  }
  function tune(event,n){
    const bar=(notes,delay=.092)=>notes.forEach((f,i)=>bell(f,i*delay));
    if(event==="start")bar([329.63,493.88,659.26]);
    if(event==="yes")bar([659.26,830.61,987.77],.078);
    if(event==="no")bar([587.33,440],.13);
    if(event==="won")bar([493.88,659.26,739.99,987.77,880,987.77,1318.51],.148);
    if(event==="house")bar([440,554.37],.074);
    if(event==="stop"){
      const f=[392,440,493.88,523.25,587.33,659.26][n-1];
      tone(f*.948,0,.847,.112,"sine",f*1.032,.072);
      tone(f*1.207,0,.826,.052,"triangle",f*1.272,.089);
      bell(f*1.5,.216,.088);
    }
  }
  let previous=null,last=-1,joint=-1;
  function move(s,d,ticking,driving){
    const now=ctx.currentTime;
    if(ticking&&now-last>.16){
      glide(filter.frequency,214+s.force*21,.11);
      glide(wind.gain,Math.min(.23,s.force*.012)*(.85+.14*Math.sin(now*1.62)),.18);
      last=now;
    }else if(!ticking&&last>=0){glide(wind.gain,0);last=-1}
    const k=Math.floor(d/1.25);
    if((ticking||driving)&&previous!=null&&k!==previous&&now-joint>.091){
      joint=now;
      tone(167,0,.096,.125,"triangle",62,.003);
      tone(132,.046,.079,.071,"triangle",58,.004);
      tone(713,.002,.041,.019,"sine",317,.003);
    }
    previous=k;
  }
  function silent(){glide(wind.gain,0,.025);previous=null;last=-1}
  return {move,tune,silent,setVolume:value=>glide(out.gain,limit(value)*.46,.026),stop(){breeze.stop();out.disconnect()}};
}

// Cues are opt-in per visit. No playback state is written to the browser.
export function chimes(){
  let ctx,voice,suspended=false;
  function off(){
    if(ctx){
      voice?.stop();ctx.close().catch(()=>{});
      voice=ctx=null;
    }
  }
  function on(){
    try{
      if(!ctx){ctx=new AudioContext();voice=instruments(ctx)}
      if(ctx.state!=="running")ctx.resume().catch(()=>{});
      suspended=false;voice.tune("start");
      return true;
    }catch{off();return false}
  }
  return {
    on,off,enabled:()=>!!voice,
    hush(){voice?.silent()},
    suspend(flag){
      suspended=flag;
      if(flag)voice?.silent();
      voice?.setVolume(flag?0:1);
    },
    cue:(...args)=>{if(voice&&!suspended)voice.tune(...args)},
    move:(...args)=>{if(voice&&!suspended)voice.move(...args)}
  };
}
