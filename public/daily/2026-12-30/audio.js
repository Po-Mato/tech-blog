// All sounds are synthesized in response to the driver's own controls.
export function makeAudio(book,notify){
 let idleTimer,ctx,main,motor,drive,nextNote=0,index=0,playing=false,lastGate=-1;
 const buttons=Array.from(document.querySelectorAll("[data-mute]"));
 function show(){
   for(const b of buttons) {
     b.setAttribute("aria-pressed",String(!book.data.muted));
     b.title=book.data.muted?"게임 소리 켜기":"게임 소리 끄기";
     b.querySelector("use").setAttribute("href",book.data.muted?"#i-mute":"#i-audio");
   }
 }
 function ready(){
   if(book.data.muted)return false;
   try{
     if(!ctx){
       ctx=new (window.AudioContext||window.webkitAudioContext)();
       main=ctx.createGain();main.gain.value=.24;
       const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-12;limiter.ratio.value=6;
       main.connect(limiter).connect(ctx.destination);
       drive=ctx.createGain();drive.gain.value=0;drive.connect(main);
       const low=ctx.createBiquadFilter();low.type="lowpass";low.frequency.value=360;low.connect(drive);
       motor=ctx.createOscillator();motor.type="sawtooth";motor.frequency.value=44;
       motor.connect(low);motor.start();
     }
     clearTimeout(idleTimer);
     if(ctx.state!=="running")ctx.resume().catch(silence);
     return true;
   }catch{silence();return false}
 }
 function silence(){
   book.set("muted",true);show();notify("소리를 재생할 수 없습니다.");
 }
 function tone(hz,len=.1,amp=.2,type="square",delay=0,end=hz){
   if(!ctx||book.data.muted)return;
   const t=ctx.currentTime+delay, a=ctx.createOscillator(),g=ctx.createGain();
   a.type=type;a.frequency.setValueAtTime(hz,t);a.frequency.exponentialRampToValueAtTime(end,t+len*.91);
   g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(amp,t+.005);
   g.gain.exponentialRampToValueAtTime(.0001,t+len);
   a.connect(g).connect(main);a.start(t);a.stop(t+len+.01);
 }
 const freq=i=>55*2**(i/12);
 function next(now) {
   if(nextNote>now+.045)return;
   if(nextNote<now-.12)nextNote=now;
   const n=index++%64,offset=[0,8,5,7][n>>4],delay=Math.max(0,nextNote-now);
   if(n%4===0)tone(140,.155,.74,"sine",delay,38);
   if(n%2===0)tone(freq(offset+(n%8===6?12:0)),.22,.5,"triangle",delay);
   if([3,6,9,12,14].includes(n%16))tone(freq(24+offset+[7,12,15,7,12,14,19,12][n%8]),.14,.09,"square",delay);
   if(n%4===2)tone(2020,.041,.037,"sawtooth",delay,535);
   nextNote+=60/132/4;
 }
 function idle(ms){
   clearTimeout(idleTimer);
   idleTimer=setTimeout(()=>{
     if(ctx?.state==="running")ctx.suspend().catch(()=>{});
   },ms);
 }
 const stop=()=>{
   playing=false;
   if(ctx){drive.gain.setTargetAtTime(0,ctx.currentTime,.02);main.gain.setTargetAtTime(0,ctx.currentTime,.02);idle(420)}
 };
 function on(){
   if(!ready())return;
   main.gain.setTargetAtTime(.24,ctx.currentTime,.018);nextNote=ctx.currentTime;playing=true;
 }
 for(const b of buttons)b.addEventListener("click",()=>{
   book.set("muted",!book.data.muted);show();
   if(book.data.muted){stop();return}
   on();tone(540,.12);tone(820,.14,.17,"square",.09);
   if(document.getElementById("play").hidden)idle(360);
 });
 show();
 return {
   on,stop,
   countdown(n){if(n===3){index=0;lastGate=-1}tone(n?440:880,n?.14:.33,.27,"square")},
   tick(s){
     if(!ctx||!playing||book.data.muted)return;
     next(ctx.currentTime);
     const gear=Math.floor(s.speed/17);
     drive.gain.setTargetAtTime(s.brake?.09:.19,ctx.currentTime,.08);
     motor.frequency.setTargetAtTime(38+s.speed*.77+(s.speed-gear*17)*2.4,ctx.currentTime,.05);
     if(lastGate!==s.event){
       lastGate=s.event;
       if(s.kind==="hit"){
         tone(790,.113,.21);tone(1180,.2,.17,"sine",.08);
       }
       if(s.kind==="bump")tone(223,.26,.35,"sawtooth",0,40);
     }
   },
   finish(){if(!ctx||book.data.muted)return;drive.gain.setTargetAtTime(0,ctx.currentTime,.04);
     idle(950);
     [12,16,19,24,19,24].forEach((n,i)=>tone(freq(n+12),.39,.22,"triangle",i*.09))}
 };
}
