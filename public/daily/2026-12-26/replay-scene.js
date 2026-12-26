import {coast,borders} from "./outline.js";
import {surface} from "./field.js?v=4";
import {draw,limit,TAU,canvasFor} from "./paint.js";
import {display} from "./model.js";

const W=650,H=606,X=44,Y=12;
const topCities=[108,100,115,102,133,143,159,156,184,136,168,112,138,105,101];
const preferences=new Map([[108,[-1,-1]],[100,[1,-1]],[115,[0,-1]],[159,[1,1]],[184,[1,0]],[156,[-1,0]],[143,[1,0]],[102,[1,-1]]]);
const point=s=>[s.x+X,s.y+Y];
export function layout(width,height){
  const scale=Math.min(width/W,height/H);
  const left=(width-W*scale)/2,top=(height-H*scale)/2;
  return {width,height,left,top,scale};
}
function world(c,view){
  c.translate(view.left,view.top);c.scale(view.scale,view.scale);
}
function circles(c,points,values,scale){
  c.lineWidth=Math.min(1.8,1.1/scale);
  const radius=limit(2.9/scale,2.75,4.2);
  for(const [index,station] of points.entries()){
    const [x,y]=point(station),value=values[index];
    c.beginPath();c.arc(x,y,radius,0,TAU);
    c.fillStyle=value==null?"#071930":value<0?"#e5fbff":"#fff09c";
    c.strokeStyle=value==null?"#dbebfc":value<0?"#033479dc":"#904503ce";
    c.fill();c.stroke();
  }
}
export function painter(projection){
  // WebKit may defer the copy of a canvas used as a texture. Keeping a
  // source per date prevents the second heat field from replacing the first.
  const land=new Path2D(coast),lines=new Path2D(borders),textures={prev:surface(),now:surface()},cache=new Map();
  function base(c,view,data){
    const {points,temperatures}=projection;
    const hKey=data.metric+"."+data.i;
    if(!cache.has(hKey)){
      cache.set(hKey,temperatures(data.values));
      if(cache.size>6)cache.delete(cache.keys().next().value);
    }
    const d=draw(c);
    c.save();
    world(c,view);
    c.save();c.translate(X,Y);
    c.save();
    c.shadowColor=data.freezing>50?"#455deb7a":"#06bfd770";c.shadowBlur=22;
    c.fillStyle="#0e4f86";c.fill(land,"evenodd");c.restore();
    c.save();c.clip(land,"evenodd");
    textures[data.day](c,cache.get(hKey));
    c.strokeStyle="#032e684f";c.lineWidth=1.04;c.stroke(lines);c.restore();
    c.lineWidth=1.4;c.strokeStyle="#c2f4ffb5";c.stroke(land);
    c.restore();
    circles(c,points,data.values,view.scale);
    d.ellipse(577.7+X,154+Y,1.92,1.92,"#a8e6fe");
    c.textAlign="center";c.fillStyle="#a9d6ff91";
    c.font="600 "+limit(12/view.scale,12.5,17)+"px Frost, sans-serif";
    c.fillText("독도",577+X,182+Y);
    c.fillText("서   해",22+X,293+Y);c.fillText("동   해",478+X,285+Y);
    c.restore();
  }
  function labels(c,view,id,data,{compact=false,split=false,card=false}={}){
    const {points}=projection;
    const s=view.scale,d=draw(c),font=limit((compact?11.3:14.5)/s,13.8,22);
    const size=card?Math.max(21,font):font;
    const byId=code=>points.findIndex(p=>p.id===code);
    const avoid=[],visible=[];
    if(split){
      // Keep both date badges clear even when an edge station is selected.
      const w=Math.min(64,view.width*.2),h=41;
      for(const x of [w*.5,view.width-w*.5]){
        avoid.push([(x-view.left)/s,(h*.5-view.top)/s,w/s,h/s]);
      }
    }
    c.save();world(c,view);
    const order=[id,...topCities.filter(code=>code!==id).slice(0,compact?8:10)];
    const taken=(x,y,w,h)=>avoid.some(([a,b,m,n])=>Math.abs(x-a)<(w+m)*.5+7&&Math.abs(y-b)<(h+n)*.5+6);
    const [sx,sy]=point(points[byId(id)]);
    for(const code of order){
      const i=byId(code),site=points[i],[x,y]=point(site);
      const active=code===id;
      const n=active?size*1.13:size;
      const value=data.values[i];
      const word=site.name;
      const second=split?"":value==null?"—":display(value,"°");
      c.font="750 "+n+"px Frost, sans-serif";
      const w=Math.max(c.measureText(word).width,c.measureText(second).width)+n*(active?1.12:.44);
      const h=(split?1.4:2.49)*n;
      const offsets=[preferences.get(code)||[1,-1],[1,0],[-1,0],[0,-1],[0,1],[-1,-1],[1,-1],[1,1],[-1,1],[0,-1.6],[0,1.65],[-1.52,0],[1.52,0]];
      let best=null,cost=Infinity;
      for(let j=0;j<offsets.length;j++){
        const [mx,my]=offsets[j];
        const a=x+mx*(w*.5+(active?19:10)),b=y+my*(h*.5+(active?17:9));
        if(a<w/2+3||a>W-w/2-3||b<h/2+6||b>H-h/2-6||taken(a,b,w,h))continue;
        if(!active&&Math.abs(a-sx)<w/2+20&&Math.abs(b-sy)<h/2+20)continue;
        const hit=points.filter(p=>p!==site&&Math.abs(a-p.x-X)<w/2+1&&Math.abs(b-p.y-Y)<h/2+1).length;
        const score=j+hit*1.46;
        if(score<cost){best=[a,b];cost=score}
      }
      if(!best&&!active)continue;
      const [a,b]=best||[limit(x,w/2+4,W-w/2-4),limit(y-h,h/2+4,H-h/2-4)];
      avoid.push([a,b,w,h]);
      visible.push({id:code,x:a*s+view.left,y:b*s+view.top,w:w*s,h:h*s});
      const reach=active?1:Math.max(0,1-Math.min(w*.39/Math.abs(a-x),h*.45/Math.abs(b-y)));
      d.line(active?"#fff488":"#d3fbffa8",active?2.7:1.68,x,y,x+(a-x)*reach,y+(b-y)*reach);
      if(active){
        d.ellipse(x,y,15,15,"#faff971c",0,"#fff480cd",2.2);
        d.ellipse(x,y,7.5,7.5,"#fffb8f",0,"#182440",2.72);
        d.round(a-w/2,b-h/2,w,h,7.6,"#fbff99");
      }
      c.textAlign="center";c.textBaseline="middle";
      c.fillStyle=active?"#10233e":"#f7ffff";c.strokeStyle="#041831cb";c.lineWidth=n*.32;
      const print=(label,baseline)=>{
        if(!active)c.strokeText(label,a,baseline);
        c.fillText(label,a,baseline);
      };
      print(word,b+(second?-.51:.04)*n);
      if(second)print(second,b+n*.57);
    }
    c.restore();
    return visible;
  }
  return {base,labels};
}
export function scene(projection,{container,after,ink,update}){
  const paint=painter(projection);
  let view,ratio,hits=[],memo,stale=true;
  let halves;
  function divide(value){
    if(!halves)return;
    // One backing-store pixel boundary works at fractional CSS pixel ratios.
    const c=after.getContext("2d"),cut=Math.round(after.width*value/100);
    c.save();c.resetTransform();c.clearRect(0,0,after.width,after.height);
    if(cut)c.drawImage(halves[0],0,0,cut,after.height,0,0,cut,after.height);
    const rest=after.width-cut;
    if(rest)c.drawImage(halves[1],cut,0,rest,after.height,cut,0,rest,after.height);
    c.restore();
  }
  function measure(){
    const width=container.clientWidth,height=container.clientHeight;
    const scale=Math.min(2.5,Math.max(1.4,devicePixelRatio||1));
    if(!width||!height||view&&view.width===width&&view.height===height&&scale===ratio)return;
    view=layout(width,height);ratio=scale;
    for(const el of [after,ink]){
      el.width=Math.round(width*ratio);el.height=Math.round(height*ratio);
      el.getContext("2d").setTransform(el.width/width,0,0,el.height/height,0,0);
    }
    halves=null;stale=true;
  }
  function show(state,series){
    measure();if(!view)return;
    const pair=state.split!=null,from=series[state.hour],to=series[24+state.hour],data=state.day==="prev"?from:to;
    const key=[pair,state.day,state.hour,state.metric].join(".");
    if(stale||memo!==key){
      if(pair){
        if(!halves)halves=[0,1].map(()=>canvasFor(view.width,view.height,ratio).canvas);
        [from,to].forEach((sheet,i)=>{
          const c=halves[i].getContext("2d");
          c.clearRect(0,0,view.width,view.height);
          paint.base(c,view,sheet);
        });
        divide(state.split);
      }else{
        halves=null;
        const c=after.getContext("2d");
        c.clearRect(0,0,view.width,view.height);
        paint.base(c,view,data);
      }
      memo=key;stale=false;
    }
    const c=ink.getContext("2d");
    c.clearRect(0,0,view.width,view.height);
    hits=paint.labels(c,view,state.id,data,{compact:view.width<535||view.height<405,split:pair});
  }
  const observer=new ResizeObserver(()=>{measure();update()});
  function nearby(clientX,clientY,touch){
    if(!view)return [];
    const box=container.getBoundingClientRect(),x=clientX-box.left,y=clientY-box.top;
    const tag=hits.find(b=>Math.abs(x-b.x)<b.w/2&&Math.abs(y-b.y)<b.h/2);
    if(tag)return [tag.id];
    const {points}=projection;
    const ranked=points.map(p=>{
      const [a,b]=point(p);
      return {id:p.id,d:Math.hypot(a*view.scale+view.left-x,b*view.scale+view.top-y)};
    }).sort((a,b)=>a.d-b.d);
    return ranked.filter(item=>item.d<(touch?24:16)&&item.d<=ranked[0].d+(touch?7:2)).map(item=>item.id);
  }
  function snapshot(state,series,w=780,h=728){
    const ctx=canvasFor(w,h),v=layout(w,h);
    const data=series[state.hour+(state.day==="prev"?0:24)];
    paint.base(ctx,v,data);
    paint.labels(ctx,v,state.id,data,{compact:true,card:true});
    return ctx.canvas;
  }
  return {show,nearby,snapshot,divide,open:()=>observer.observe(container),close(){
    observer.disconnect();stale=true;halves=null;
  }};
}
