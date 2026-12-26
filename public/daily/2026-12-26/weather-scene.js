import {W,H,draw,limit,random,TAU} from "./paint.js";
import {turbine,landscape} from "./landscape.js";
import {observer,sensors} from "./observer.js";

const seeds=random(1916);
const particles=Array.from({length:142},()=>({
  x:seeds()*1200,y:seeds()**.73*428+50,z:seeds()*.86+.24,
  wave:seeds()*TAU,size:.36+seeds()**1.63*1.7
}));
function stream(d,offset,t,wind,cold){
  if(!wind)return;
  const n=Math.round(limit(wind/18)*108)+20;
  const speed=limit(wind/23);
  const {c,ellipse,line}=d;
  for(let i=0;i<n;i++){
    const s=particles[i],x=((s.x+offset*(.3+s.z))%1210)-176;
    if(x< -15||x>W+60)continue;
    const y=s.y+Math.sin(s.wave+t)*6+Math.cos(x*.01+s.wave)*3;
    c.globalAlpha=(.32+speed*.25)*limit(wind/2)*(.33+.66*cold);
    if(s.z>.72||i%6===0){
      const l=2.2+speed*s.z*(i%6===0?64:17);
      line("#f7fcff",.65+s.size*.48,x-l,y+1.3,x,y);
    }else ellipse(x,y,s.size*1.05,s.size*.83,"#fafdff");
  }
  c.globalAlpha=1;
}
function drawFrame(d,l,settings,t,phase,angle,offset,rotor){
  const {kind,p,base}=l;
  const air=settings.air/10,wind=settings.speed/10;
  const cold=limit((3-air)/24);
  d.c.drawImage(base,0,0,W,H);
  if(kind==="ridge"){
    turbine(d,p,494,290,52,-rotor*1.37+.8);
    turbine(d,p,552,272,66,-rotor*.96);
    turbine(d,p,702,248,40,-rotor*1.43+1.08);
  }
  if(air<=3)d.box(0,0,W,H,"rgba(33,120,229,"+cold*.122+")");
  else d.box(0,0,W,H,"rgba(255,209,98,"+((air-3)*.011)+")");
  sensors(d,p,wind,phase,angle,air);
  observer(d,p,air,wind,t,phase);
  stream(d,offset,t,wind,cold);
}
export function posterFrame(d,l,settings,t=2.39){
  const wind=settings.speed/10;
  drawFrame(d,l,settings,t,3.4+wind*.08,1.18,353,.45);
}
export function animate(canvas){
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  let paused=motion.matches,visible=false,open=false;
  let settings,land,context,handle=0,key="",then=0;
  const active=()=>!paused&&open&&!document.hidden&&visible;
  let elapsed=2.4,phase=0,angle=.74,offset=0,rotor=.1;
  function render(delta=0){
    if(!settings||!context||!land)return;
    if(paused){
      posterFrame(context,land,settings);
      return;
    }
    const wind=settings.speed/10;
    elapsed+=delta;
    phase+=delta*(.93+Math.sqrt(wind)*1.77);
    angle+=delta*wind*1.06;
    offset+=delta*wind*20;
    rotor+=delta*Math.sqrt(wind)*.54;
    drawFrame(context,land,settings,elapsed,phase,angle,offset,rotor);
  }
  function frame(ms){
    if(!active()){handle=0;return}
    if(!then)then=ms-36;
    if(ms-then>=1000/32){
      render(limit((ms-then)/1000,0,.08));then=ms;
    }
    handle=requestAnimationFrame(frame);
  }
  function sync(){
    if(active()&&!handle){then=0;handle=requestAnimationFrame(frame)}
    if(!active()&&handle){cancelAnimationFrame(handle);handle=0}
  }
  function fit(){
    if(!settings||!open)return;
    const width=canvas.getBoundingClientRect().width;
    if(width<1)return;
    const k=limit(Math.round(width*Math.min(devicePixelRatio,2.4))/W,.36,2.25);
    const current=[settings.id,settings.hour,k].join(":");
    if(key!==current){
      key=current;
      canvas.width=W*k;canvas.height=H*k;
      const c=canvas.getContext("2d",{alpha:false});
      c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);context=draw(c);
      land=landscape(settings.id,settings.hour,k);
    }
    render();
  }
  const resize=new ResizeObserver(fit),io=new IntersectionObserver(entries=>{
    visible=entries.at(-1).isIntersecting;sync();
  });
  io.observe(canvas);resize.observe(canvas);
  document.addEventListener("visibilitychange",sync);
  motion.addEventListener("change",e=>api.pause(e.matches));
  const api={
    show(s){
      settings=s;open=true;fit();sync();
    },
    close(){
      open=false;sync();
      // Release the high-DPI layer before opening the map or game.
      key="";land=null;context=null;canvas.width=1;canvas.height=1;
    },
    isPaused:()=>paused,
    pause(yes){paused=yes;render();sync();canvas.dispatchEvent(new Event("animationchange"))},
    exportTo(c,x,y,w){
      const ratio=w/W,layer=landscape(settings.id,settings.hour,ratio);
      c.save();c.translate(x,y);c.scale(ratio,ratio);
      c.beginPath();c.rect(0,0,W,H);c.clip();posterFrame(draw(c),layer,settings);c.restore();
    }
  };
  return api;
}
