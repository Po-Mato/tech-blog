// Self-contained, opt-in instrument bank. Nothing plays until a user gesture.
export function soundscape(){
  let ctx,master,wind,cutoff,motor,rpm,playing=false,enabled=false,beat=0,step=0;
  const themes=[
    [[0,4,7,11],[5,9,12,16],[9,12,16,19],[7,11,14,19]],
    [[0,3,7,10],[8,12,15,19],[5,8,12,15],[10,14,17,22]],
    [[0,3,7,12],[3,7,10,14],[8,12,15,19],[5,8,12,17]]
  ];
  function create(){
    ctx=new AudioContext();
    master=ctx.createGain();master.gain.value=.001;
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-12;limiter.knee.value=15;
    master.connect(limiter).connect(ctx.destination);
    const source=ctx.createBufferSource(),buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
    const data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    source.buffer=buffer;source.loop=true;
    cutoff=ctx.createBiquadFilter();cutoff.type="bandpass";cutoff.Q.value=1.2;
    wind=ctx.createGain();wind.gain.value=.0001;source.connect(cutoff).connect(wind).connect(master);source.start();
    motor=ctx.createGain();motor.gain.value=.0001;
    rpm=ctx.createOscillator();rpm.type="triangle";rpm.frequency.value=68;
    rpm.connect(motor).connect(master);rpm.start();
  }
  function ramp(param,value,t=.06){
    param.cancelScheduledValues(ctx.currentTime);
    param.setTargetAtTime(value,ctx.currentTime,t);
  }
  function silence(){
    playing=false;
    if(!ctx||!wind||!motor)return;
    ramp(wind.gain,.00001,.035);ramp(motor.gain,.00001,.035);
  }
  function toggle(on){
    if(!on){
      enabled=false;silence();
      if(ctx&&master)ramp(master.gain,.00001,.02);
      return false;
    }
    try{
      if(!ctx)create();
      if(ctx.state!=="running")ctx.resume().catch(()=>{});
      ramp(master.gain,.48,.03);enabled=true;
      return true;
    }catch{enabled=false;return false}
  }
  function note(pitch,delay=0,duration=.2,volume=.13,type="sine",bend=1){
    if(!ctx||!enabled)return;
    const os=ctx.createOscillator(),g=ctx.createGain(),start=ctx.currentTime+delay;
    const hz=261.626*2**(pitch/12);
    os.type=type;os.frequency.setValueAtTime(hz,start);
    if(bend!==1)os.frequency.exponentialRampToValueAtTime(hz*bend,start+duration);
    g.gain.setValueAtTime(.00001,start);
    g.gain.exponentialRampToValueAtTime(volume,start+.012);
    g.gain.exponentialRampToValueAtTime(.00001,start+duration+.015);
    os.connect(g).connect(master);os.start(start);os.stop(start+duration+.05);
  }
  function event(e){
    if(!enabled)return;
    const arp=(steps,interval,t=.35,level=.15)=>steps.forEach((n,i)=>note(n,i*interval,t,level));
    switch(e.type){
      case "gate":{
        const n=[0,2,4,7,9,12,14,16][(e.chain-1)%8];
        note(n+5,0,.285,.166);
        if(e.centered)note(n+17,.052,.36,.12);
        if(e.heat)arp([12,16,19],.064,.49,.12);
        break;
      }
      case "hit":note(-7,0,.41,.24,"triangle",.17);note(-12,.055,.51,.23,"triangle",.21);break;
      case "miss":note(-4,0,.24,.123,"sine",.62);break;
      case "pulse":note(0,0,.56,.188,"triangle",2);arp([7,12,19,24],.048);break;
      case "ready":case "restore":arp([14,19],.074);break;
      case "shield":arp([19,12,14,19],.06);break;
      case "tick":note(e.go?19:12,0,e.go?.43:.14,.17);break;
      case "win":arp([0,4,7,12,7,14,16,19],.103,.85);break;
      case "finish":arp([9,7,4,2],.16,.75);break;
      case "switch":arp([7,14],.052,.24,.126);break;
    }
  }
  function update(r){
    if(!ctx||!enabled)return;
    const t=ctx.currentTime;
    if(!playing){playing=true;beat=t;step=0}
    if(beat-t>.06)return;
    const k=r.boost?.62:1;
    ramp(wind.gain,(.09+Math.abs(r.wind)*.22)*k);
    ramp(cutoff.frequency,(437+457*Math.abs(r.wind)+96*Math.abs(r.vy))*k,.15);
    ramp(motor.gain,.053*k);
    ramp(rpm.frequency,(65+3.6*r.vy+Math.abs(r.bank)*8+2*Math.sin(r.time*6))*k);
    const part=Math.floor(r.course.tier/4);
    const chord=themes[part][Math.floor(step/16)%4];
    const delta=Math.max(0,beat-t);
    if(step%8===0)note(chord[0]-12,delta,.91,.088,"triangle");
    const n=[0,1,2,1,3,2,1,2][step%8];
    if(step%4!==1||r.chain>=5)note(chord[n],delta,.46,step%4===0?.077:.044);
    if(step%8===6&&r.chain>=3)note(chord[2]+12,delta,.6,.042);
    beat=Math.max(beat,t)+(r.boost?.36:.229-part*.023);
    step++;
  }
  function dispose(){
    silence();enabled=false;
    if(ctx){ctx.close().catch(()=>{});ctx=null}
  }
  return {toggle,event,update,silence,dispose};
}
