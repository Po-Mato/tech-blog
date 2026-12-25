import {HEIGHT,begin,plan,flavor,offset,tolerance,clamp} from "./model.js";
import {pastry,random} from "./pastry.js";
const smooth=t=>t*t*(3-2*t);
const mix=(from,to,t)=>from+(to-from)*t;

export function makeBoard(canvas,hud,onLand,onFinish,sound){
  const c=canvas.getContext("2d");
  const art=pastry(c);
  const reduce=matchMedia("(prefers-reduced-motion:reduce)");
  let w=0,h=0,scale=1,ground=0,top=0,px=1;
  let state=begin(),phase="idle",paused=false,clock=0,frame=0,stamp=0;
  let shift=0,pending,previous,lift,flakes=[];
  const cache=new Map();
  function nextFrame(){
    if(!paused&&!frame&&phase!=="idle"&&phase!=="result")frame=requestAnimationFrame(tick);
  }
  function moveTo(name){
    phase=name;clock=0;
    canvas.dataset.phase=name;
    if(name!=="glide")delete canvas.dataset.aligned;
  }
  function groundAt(n){
    return Math.max(ground-n*HEIGHT*scale,top+158*scale);
  }
  function fit(){
    if(!canvas.clientWidth||!canvas.clientHeight)return;
    w=canvas.clientWidth;h=canvas.clientHeight;
    px=Math.min(2,devicePixelRatio||1,2500/Math.max(w,h));
    canvas.width=Math.round(w*px);canvas.height=Math.round(h*px);
    const compact=h<520&&w>h;
    top=hud.getBoundingClientRect().bottom+(compact?7:25);
    const room=h-top-(compact?15:66);
    scale=Math.min(w/405,room/331,1.55);
    scale=Math.max(.33,scale);
    ground=h-(compact?9:62)-94*scale;
    cache.clear();render();
  }
  new ResizeObserver(fit).observe(canvas);
  new ResizeObserver(fit).observe(hud);
  document.fonts.ready.then(fit);
  function slice(x,y,layer,turn=0){
    const {w:width,flavor:taste}=layer;
    const key=width.toFixed(2)+"-"+taste;
    if(!cache.has(key)){
      const face=document.createElement("canvas"),s=Math.min(3,Math.ceil(scale*px*1.1));
      face.width=Math.ceil((width+10)*s);face.height=(HEIGHT+10)*s;
      const ctx=face.getContext("2d");ctx.scale(s,s);ctx.translate(face.width/(2*s),5);
      pastry(ctx).slice(width,taste);cache.set(key,face);
      if(cache.size>48)cache.delete(cache.keys().next().value);
    }
    const image=cache.get(key);
    c.save();c.translate(x,y+HEIGHT*.5);c.rotate(turn);
    c.drawImage(image,-width/2-5,-HEIGHT/2-5,width+10,HEIGHT+10);
    c.restore();
  }
  function burst(){
    if(reduce.matches)return;
    const rand=random(state.count*418+19);
    const n=pending.goal?105:pending.boost?40:pending.exact?24:11;
    const colors=["#f0274d","#ffd33f","#fffce5","#ff8088","#31b88a"];
    for(let i=0;i<n;i++){
      const side=i%2?1:-1;
      flakes.push({
        x:state.x+side*state.w*(.21+.29*rand()),y:groundAt(state.count)/scale+27,
        speedX:side*(20+155*rand()),speedY:-(65+rand()*(pending.goal?384:184)),
        theta:rand()*6.28,color:colors[i%5],size:rand()*3+2,age:0,life:(pending.goal?.89:.46)+.38*rand(),
        star:pending.exact&&i%3===0
      });
    }
  }
  function guide(from,to,x,half,aligned){
    c.save();
    c.fillStyle=aligned?"#fffaad79":"#ffffea4d";
    c.fillRect(x-half,from,half*2,to-from);
    c.lineWidth=2.3;c.lineCap="round";c.strokeStyle=aligned?"#217861":"#63304794";
    if(!aligned)c.setLineDash([4,6]);
    c.beginPath();
    for(const dx of [-half,half]){
      c.moveTo(x+dx,from);c.lineTo(x+dx,to);
    }
    c.stroke();
    c.fillStyle=aligned?"#1c8f62":"#84354c";
    c.beginPath();c.moveTo(x-6,to-14);c.lineTo(x+6,to-14);c.lineTo(x,to-7);c.fill();
    c.restore();
  }
  function render(){
    if(!w||phase==="idle")return;
    c.setTransform(px,0,0,px,0,0);c.clearRect(0,0,w,h);
    c.save();c.translate(w/2,0);c.scale(scale,scale);
    const active=phase==="glide"||phase==="fall";
    const t=phase==="land"?smooth(clamp(clock/.157,0,1)):1;
    let center=state.x,anchor=groundAt(state.count)/scale;
    if(phase==="land"){
      center=mix(previous.x,state.x,t);
      anchor=mix(groundAt(previous.count)/scale-HEIGHT,anchor,t);
    }
    const flight=top/scale+Math.max(0,(anchor-top/scale-253)*.36);
    const plateY=anchor+state.count*HEIGHT;
    c.translate(-center,0);
    if(plateY<h/scale+33){c.save();c.translate(0,plateY);art.podium();c.restore()}
    for(let i=state.stack.length-1;i>=0;i--){
      const layer=state.stack[i],y=anchor+(state.stack.length-1-i)*HEIGHT;
      if(y>h/scale+10)break;
      slice(layer.x,y,layer);
    }
    if(active){
      const align=Math.abs(shift)<=tolerance(state);
      if(phase==="glide"){
        const flag=align?"yes":"no";
        if(canvas.dataset.aligned!==flag)canvas.dataset.aligned=flag;
      }
      const airtime=phase==="fall"?clamp(clock/lift,0,1):0;
      const dest=anchor-HEIGHT;
      const y=mix(flight,dest,airtime*airtime);
      const x=state.x+shift*(align?1-airtime:1);
      if(phase==="glide")guide(flight+HEIGHT+4,anchor-1,state.x,state.w/2,align);
      if(phase==="glide"&&align){
        c.save();c.shadowColor="#ffbd00";c.shadowBlur=13;
        c.fillStyle="#fffcca";c.fillRect(x-state.w/2,y,state.w,HEIGHT);c.restore();
      }
      slice(x,y,{w:state.w,flavor:flavor(state.count)});
      if(phase==="glide"&&align&&state.w<211){
        for(const d of [-1,1])art.sprinkle(x+d*(state.w/2+12),y+HEIGHT*.42,7.6);
      }
      if(phase==="glide"&&state.count===0){
        c.save();c.translate(x,y-11);c.lineJoin="round";c.lineCap="round";
        c.strokeStyle="#923f52";c.lineWidth=2;
        c.beginPath();
        for(const d of [-1,1]){
          c.moveTo(9*d,0);c.lineTo(d*31,0);c.lineTo(d*26,-4);
          c.moveTo(d*31,0);c.lineTo(d*26,4);
        }
        c.stroke();c.restore();
      }
    }
    for(const p of flakes){
      const a=p.age;
      if(a>p.life)continue;
      if(p.piece){
        slice(p.x+a*p.speedX,p.y+735*a*a+36*a,p.layer,p.theta*3.6*a);
        continue;
      }
      const x=p.x+a*p.speedX,y=p.y+a*p.speedY+338*a*a;
      c.save();c.translate(x,y);c.rotate(p.theta+5*a);
      c.globalAlpha=Math.min(1,(p.life-a)*5);
      if(p.star)art.sparkle(0,0,p.size*2.3,"#fff874","#da7821",.95);
      else{c.fillStyle=p.color;c.fillRect(-p.size/2,-p.size,p.size,p.size*1.9)}
      c.restore();
    }
    if((phase==="land"&&pending.goal)||phase==="result"){
      c.save();c.translate(state.x,anchor);art.topper(state.w);c.restore();
    }
    c.restore();
  }
  function broken(layer){
    if(reduce.matches||layer.w<1)return;
    const side=Math.sign(pending.shift);
    flakes.push({piece:true,age:0,life:1.25,x:layer.x,y:groundAt(previous.count)/scale-HEIGHT,
      speedX:side*103,theta:side,layer});
  }
  function update(dt){
    clock+=dt;
    for(const p of flakes)p.age+=dt;
    flakes=flakes.filter(p=>p.age<p.life);
    if(phase==="glide"){
      shift=offset(state,clock);
    }else if(phase==="fall"&&clock>=lift){
      previous=state;
      if(pending.miss){
        moveTo("miss");sound.play("miss");broken(pending.drop);
      }else{
        state=pending.next;
        moveTo("land");burst();
        if(pending.scrap)broken(pending.scrap);
        sound.play(pending.goal?"goal":pending.boost?"bonus":pending.exact?"perfect":"land",state.combo);
        onLand(state,pending,groundAt(state.count)-45*scale);
      }
    }else if(phase==="land"&&!pending.goal&&clock>=.171){
      glide();
    }else if((phase==="miss"&&clock>.58)||(phase==="land"&&pending.goal&&clock>.98)){
      moveTo("result");flakes=[];onFinish(state,pending.goal===true);
    }
  }
  function tick(ms){
    frame=0;
    if(paused||phase==="idle")return;
    const dt=stamp?clamp((ms-stamp)/1000,0,.052):0;
    stamp=ms;update(dt);render();nextFrame();
  }
  function glide(){
    moveTo("glide");shift=offset(state,0);pending=null;
  }
  function start(keep=false){
    cancelAnimationFrame(frame);frame=stamp=0;paused=false;flakes=[];
    if(!keep)state=begin();
    glide();fit();nextFrame();
  }
  function drop(){
    if(phase!=="glide"||paused)return;
    pending=plan(state,shift);lift=reduce.matches?.085:.181;
    moveTo("fall");sound.play("tap");
  }
  function pause(){
    if(phase==="result"||phase==="idle"||paused)return false;
    paused=true;cancelAnimationFrame(frame);frame=0;return true;
  }
  function resume(){
    if(!paused)return;
    paused=false;stamp=0;fit();nextFrame();
  }
  function stop(){
    paused=false;cancelAnimationFrame(frame);frame=0;
    flakes=[];cache.clear();moveTo("idle");
  }
  return {start,drop,pause,resume,stop,get score(){return state.count}};
}
