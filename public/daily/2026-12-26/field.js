import {rgb,windVector,project} from "./model.js";

// A reusable inverse-distance grid. Numerical labels always come directly from observations.
export const CELL=5, LEFT=-200, TOP=-90, NC=192, NR=158;
const LEN=NC*NR, K=9;
export async function grid(stations){
  let slice=performance.now();
  const yieldFrame=()=>globalThis.scheduler?.yield?globalThis.scheduler.yield():new Promise(done=>setTimeout(done,0));
  const points=stations.map(s=>{const [x,y]=project(s.lon,s.lat);return {...s,x,y}});
  const ids=new Uint8Array(LEN*K), weights=new Float32Array(LEN*K);
  const heat=new Float32Array(LEN),u=new Float32Array(LEN),v=new Float32Array(LEN);
  // Use a taper towards the tenth neighbour to keep the boundary between cells smooth.
  const d=new Float64Array(K+1), candidates=new Uint8Array(K+1);
  for(let i=0;i<LEN;i++){
    if(i%256===0&&performance.now()-slice>=6){
      await yieldFrame();
      slice=performance.now();
    }
    d.fill(Infinity);
    const x=LEFT+(i%NC)*CELL,y=TOP+Math.floor(i/NC)*CELL;
    for(let j=0;j<points.length;j++){
      const station=points[j],dx=station.x-x,dy=station.y-y;
      const distance=dx*dx+dy*dy;
      if(distance>=d[K])continue;
      let p=K;
      while(p && distance<d[p-1]){
        d[p]=d[p-1];candidates[p]=candidates[p-1];p--;
      }
      d[p]=distance;candidates[p]=j;
    }
    for(let j=0;j<K;j++){
      ids[i*K+j]=candidates[j];
      weights[i*K+j]=Math.max(0,1/(d[j]+36)-1/(d[K]+36));
    }
  }
  if(performance.now()-slice>=4)await yieldFrame();
  function set(state){
    const readings=points.map(s=>s[state.day][state.hour]);
    const vectors=readings.map(row=>{
      if(row?.[2]==null||row[3]==null)return null;
      const [x,y]=windVector(row[3]);
      return [x*row[2]/10,y*row[2]/10];
    });
    for(let i=0;i<LEN;i++){
      let su=0,sv=0,st=0,nw=0,nt=0;
      for(let j=0;j<K;j++){
        const o=i*K+j,key=ids[o],weight=weights[o],vec=vectors[key],value=readings[key]?.[state.metric];
        if(value!=null){nt+=weight;st+=value*weight}
        if(vec){nw+=weight;su+=vec[0]*weight;sv+=vec[1]*weight}
      }
      heat[i]=nt>0?st/nt:NaN;u[i]=nw?su/nw:0;v[i]=nw?sv/nw:0;
    }
  }
  // Additional views use the exact same geometry and weights without changing
  // the map's last time or its animated wind. A missing value has no weight.
  function temperatures(values){
    const result=new Float32Array(LEN);
    for(let i=0;i<LEN;i++){
      let total=0,weight=0;
      for(let j=0;j<K;j++){
        const off=i*K+j,value=values[ids[off]];
        if(value!=null){total+=value*weights[off];weight+=weights[off]}
      }
      result[i]=weight>0?total/weight:NaN;
    }
    return result;
  }
  return {points,set,heat,u,v,temperatures};
}
export function surface(){
  const colors=Array.from({length:601},(_,i)=>rgb(i-400));
  const image=document.createElement("canvas");image.width=NC;image.height=NR;
  const plane=image.getContext("2d"),buffer=plane.createImageData(NC,NR);
  return (ctx,heat)=>{
    const px=buffer.data;
    for(let i=0;i<LEN;i++){
      const color=colors[Math.round(heat[i])+400];
      if(!color){px[4*i+3]=0;continue}
      px[4*i]=color[0];px[4*i+1]=color[1];px[4*i+2]=color[2];px[4*i+3]=255;
    }
    plane.putImageData(buffer,0,0);
    ctx.imageSmoothingQuality="high";
    ctx.drawImage(image,LEFT-CELL/2,TOP-CELL/2,NC*CELL,NR*CELL);
    // Isotherms every 2.5 °C. Only rendered within the land path.
    ctx.lineWidth=.93;ctx.strokeStyle="rgba(220,246,255,.25)";ctx.beginPath();
    for(let y=0;y<NR-1;y++){
      const py=TOP+y*CELL;
      if(py<0||py>580)continue;
      for(let x=0;x<NC-1;x++){
        const px=LEFT+x*CELL,i=y*NC+x;
        if(px<0||px>550)continue;
        const a=heat[i],b=heat[i+1],c=heat[i+NC+1],d=heat[i+NC];
        const low=Math.min(a,b,c,d),high=Math.max(a,b,c,d);
        for(let level=(Math.floor(low/25)+1)*25;level<=high;level+=25){
          let n=0;
          const point=(u,v)=>{if(n++%2===0)ctx.moveTo(u,v);else ctx.lineTo(u,v)};
          if((a<level)!==(b<level))point(px+CELL*(level-a)/(b-a),py);
          if((b<level)!==(c<level))point(px+CELL,py+CELL*(level-b)/(c-b));
          if((d<level)!==(c<level))point(px+CELL*(level-d)/(c-d),py+CELL);
          if((a<level)!==(d<level))point(px,py+CELL*(level-a)/(d-a));
        }
      }
    }
    ctx.stroke();
  };
}

// Draw a short section of each streamline and end it at the current particle.
export function breezes(canvas,field){
  const ctx=canvas.getContext("2d");
  let r=21900026;
  const random=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296);
  let trails=[],running=false,inView=true,anim=0,prev=0,zoom=1,left=0,top=0,reset=false;
  const limit=(k,max)=>Math.min(max-2,Math.max(0,k));
  function update(t,dt){
    const a=limit((t.x-LEFT)/CELL,NC),b=limit((t.y-TOP)/CELL,NR);
    const i=(b|0)*NC+(a|0),dx=a%1,dy=b%1;
    const blend=f=>(1-dy)*((1-dx)*f[i]+dx*f[i+1])+dy*((1-dx)*f[i+NC]+dx*f[i+NC+1]);
    const vx=blend(field.u),vy=blend(field.v);
    const s=18/Math.sqrt(2+Math.sqrt(vx*vx+vy*vy));
    t.x+=dt*vx*s;t.y+=dt*vy*s;t.age+=dt;
    t.tail.push([t.x,t.y]);if(t.tail.length>14)t.tail.shift();
  }
  function start(randomAge){
    const t={x:-160+random()*860,y:-25+random()*663,age:0,life:1.8+random()*2.4,tail:[],shade:random()};
    if(randomAge){t.age=random()*t.life*.76;for(let j=0;j<14;j++)update(t,.035)}
    return t;
  }
  function clear(){ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height)}
  function frame(now){
    if(!running||!inView||document.hidden){anim=0;return}
    anim=requestAnimationFrame(frame);
    if(now-prev<32)return;
    if(reset){trails=Array.from({length:canvas.clientWidth<520?380:590},()=>start(true));reset=false}
    const dt=Math.min(.065,(now-prev)/1000);
    prev=now;clear();ctx.setTransform(zoom,0,0,zoom,left,top);
    ctx.strokeStyle="#cef3ff";ctx.lineCap="round";
    for(let i=0;i<trails.length;i++){
      const t=trails[i];
      if(t.age>t.life||t.x>710||t.x< -180||t.y< -85||t.y>676){trails[i]=start(false);continue}
      update(t,dt);
      const tail=t.tail;
      const alpha=(.16+t.shade*.54)*Math.min(1,t.age*2,(t.life-t.age)*2);
      if(alpha<=0)continue;
      for(let k=0;k<3;k++){
        const first=Math.floor(k*(tail.length-1)/3),end=Math.floor((k+1)*(tail.length-1)/3);
        if(first>=end)continue;
        ctx.globalAlpha=alpha*(k+1)/3;ctx.lineWidth=.38+.39*k;
        ctx.beginPath();ctx.moveTo(...tail[first]);
        for(let j=first+1;j<=end;j++)ctx.lineTo(...tail[j]);
        ctx.stroke();
      }
    }
  }
  function refresh(){
    if(anim)cancelAnimationFrame(anim);
    anim=0;prev=0;clear();
    if(running&&inView&&!document.hidden)anim=requestAnimationFrame(frame);
  }
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;refresh()}).observe(canvas);
  document.addEventListener("visibilitychange",refresh);
  return {
    change(){reset=true;refresh()},
    enable(on){running=on;this.change()},
    resize(scale,ox,oy){
      const ratio=Math.min(2,window.devicePixelRatio||1);
      canvas.width=Math.floor(canvas.clientWidth*ratio);canvas.height=Math.floor(canvas.clientHeight*ratio);
      zoom=scale*ratio;left=ox*ratio;top=oy*ratio;refresh()
    }
  };
}
