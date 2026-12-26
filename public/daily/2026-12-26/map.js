import {display,kind} from "./model.js";
import {coast,borders} from "./outline.js";
import {grid,surface,breezes} from "./field.js?v=4";

const width=645,height=598,pad=45;
const positions=new Map([[108,[-.43,-1]],[100,[.91,-.7]],[133,[-.8,.47]],[143,[.82,-.5]],
  [159,[1,.45]],[156,[-.76,-.65]],[184,[.95,-.45]],[115,[-.35,-1]],[101,[-.1,-1]],[136,[1,-.28]],
  [102,[.45,1]],[168,[.23,1]],[165,[-1,.68]],[112,[-1,.5]],[90,[1,0]],[138,[1,0]]]);
const $=id=>document.getElementById(id);
export async function createMap(data,choose,nearby){
  const field=await grid(data), points=field.points, byId=new Map(points.map(s=>[s.id,s]));
  const coastPath=new Path2D(coast),linePath=new Path2D(borders);
  const drawSurface=surface(),wind=breezes($("flow"),field);
  const sheet=$("sheet"),viewport=$("viewport"),canvas=$("land"),labels=$("labels");
  const ctx=canvas.getContext("2d");
  const markers=new Map();
  let state,scale=1,ratio=1,compact=false,last="";
  function marker(id){
    if(markers.has(id))return markers.get(id);
    const el=document.createElement("button");
    el.type="button";el.className="marker";el.dataset.site=id;
    el.append(document.createElement("span"),document.createElement("b"));
    el.firstChild.textContent=byId.get(id).name;
    el.addEventListener("click",()=>choose(id));
    labels.append(el);markers.set(id,el);return el;
  }
  const drawDot=(x,y,size,fill,stroke,weight=1)=>{
    ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(stroke){ctx.lineWidth=weight;ctx.strokeStyle=stroke;ctx.stroke()}
  };
  function paint(){
    if(!state)return;
    const read=s=>s[state.day][state.hour]?.[state.metric];
    const place=byId.get(state.id),small=scale<.8;
    const w=canvas.width/width,h=canvas.height/height;
    ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(w,0,0,h,pad*w,0);
    ctx.lineJoin="round";
    ctx.save();
    ctx.shadowColor="#169ae983";ctx.shadowBlur=25*w;
    ctx.fillStyle="#2c7bd0";ctx.fill(coastPath,"evenodd");ctx.restore();
    ctx.save();
    ctx.clip(coastPath,"evenodd");
    drawSurface(ctx,field.heat);
    ctx.strokeStyle="rgba(6,46,104,.31)";ctx.lineWidth=1;ctx.stroke(linePath);
    ctx.restore();
    ctx.strokeStyle="#a1eaffcc";ctx.lineWidth=1.4;ctx.stroke(coastPath);
    drawDot(577.7,154,1.65,"#9feaff");
    ctx.fillStyle="#95d1ff96";ctx.font="500 "+(small?15:12)+"px Frost, sans-serif";ctx.textAlign="center";
    ctx.fillText("동   해",490,285);ctx.fillText("서   해",30,285);
    ctx.fillText("독도",577,178);
    for(const s of points){
      if(s===place)continue;
      const empty=read(s)==null;
      drawDot(s.x,s.y,(small?3.5:2.8),empty?"#0d315a":"#ebfdff",empty?"#badce6":"#13498eab",small?1.4:1.1);
    }
    const wanted=[state.id,...[...positions.keys()].filter(id=>id!==state.id).slice(0,compact?8:14)];
    markers.forEach((m,id)=>{
      if(!wanted.includes(id)){
        m.remove();markers.delete(id);
      }
    });
    for(const id of wanted){
      const node=marker(id),val=read(byId.get(id));
      node.hidden=false;node.classList.toggle("chosen",id===place.id);
      node.lastChild.textContent=display(val,"°");
      node.setAttribute("aria-label",byId.get(id).name+" "+kind(state.metric)+" "+(val==null?"기록 없음":display(val,"°C")));
      node.setAttribute("aria-pressed",String(id===place.id));
    }
    const origin=sheet.getBoundingClientRect();
    const boxes=[...document.querySelectorAll(".map-tools>*,.map-bottom>*")].map(el=>{
      const r=el.getBoundingClientRect();
      return [(r.x+r.width/2-origin.x)/scale-pad,(r.y+r.height/2-origin.y)/scale,(r.width+8)/scale,(r.height+8)/scale];
    });
    boxes.push([577,172,35,29]);
    const sizes=new Map(wanted.map(id=>{
      const r=marker(id).getBoundingClientRect();return [id,[(r.width+3)/scale,(r.height+3)/scale]];
    }));
    const inside=(x,y,w,h)=>x>=-pad+w/2+2&&x<=width-pad-w/2-2&&y>=h/2+4&&y<=height-h/2-7;
    const overlaps=(x,y,w,h)=>boxes.some(([a,b,c,d])=>Math.abs(a-x)<(w+c)/2+4&&Math.abs(b-y)<(h+d)/2+4);
    for(const id of wanted){
      const s=byId.get(id), active=id===place.id;
      const node=marker(id);
      const [lw,lh]=sizes.get(id);
      const offsets=[positions.get(id)||[1,-.5],[1,0],[-1,0],[0,-1],[0,1],[.95,-.87],[-.95,-.87],[.95,.87],[-.95,.87],[1.2,1.3],[-1.2,1.3],[0,1.7],[0,-1.7],[1.2,-1.3],[-1.2,-1.3]];
      let candidate,quality=Infinity;
      for(let i=0;i<offsets.length;i++){
        const [a,b]=offsets[i],x=s.x+a*(lw*.52+(active?16:9)),y=s.y+b*(lh*.57+(active?16:9));
        if(!inside(x,y,lw,lh)||overlaps(x,y,lw,lh))continue;
        if(Math.abs(x-s.x)<lw*.46+(active?10:5)&&Math.abs(y-s.y)<lh*.46+(active?10:5))continue;
        if(!active&&Math.abs(x-place.x)<lw/2+18&&Math.abs(y-place.y)<lh/2+18)continue;
        const collision=points.filter(p=>p!==s&&Math.abs(p.x-x)<lw*.46&&Math.abs(p.y-y)<lh*.46).length;
        const cost=i*.7+collision*1.25;
        if(cost<quality){candidate=[x,y];quality=cost}
      }
      if(!candidate&&!active){node.hidden=true;continue}
      const [x,y]=candidate||[s.x,s.y-49];
      boxes.push([x,y,lw,lh]);
      node.style.left=(x+pad)/width*100+"%";node.style.top=y/height*100+"%";
      const end=active?1:Math.max(0,1-Math.min((lw*.43)/Math.abs(x-s.x),(lh*.43)/Math.abs(y-s.y)));
      ctx.strokeStyle=active?"#f8ff9a":"#e5f8ffb8";ctx.lineWidth=active?(small?2.6:1.8):.98/scale;
      ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(s.x+(x-s.x)*end,s.y+(y-s.y)*end);ctx.stroke();
      if(!active&&read(s)!=null)drawDot(s.x,s.y,small?4.3:3.4,"#f4feff","#17467c",1);
    }
    const radius=small?8.5:6.5;
    drawDot(place.x,place.y,radius*2.3,"#f8ff8922","#f9ffa5ba",small?1.9:1.3);
    drawDot(place.x,place.y,radius,"#f8ff88","#182641",small?3:2.3);
  }
  let prevSize="";
  function size(){
    const vw=viewport.clientWidth,vh=viewport.clientHeight;
    const sizeKey=vw+"x"+vh+"@"+window.devicePixelRatio;
    if(!vw||!vh||prevSize===sizeKey)return;
    prevSize=sizeKey;
    compact=vw<540||vh<460;
    const top=compact?39:36,bottom=compact?35:46;
    scale=Math.min(vw/width,(vh-top-bottom)/height);
    const sw=width*scale,sh=height*scale;
    const left=(vw-sw)/2,above=top+(vh-sh-top-bottom)/2;
    Object.assign(sheet.style,{width:sw+"px",height:sh+"px",left:left+"px",top:above+"px"});
    ratio=Math.min(2.75,Math.max(1.25,window.devicePixelRatio||1));
    canvas.width=Math.ceil(sw*ratio);canvas.height=Math.ceil(sh*ratio);
    wind.resize(scale,left+pad*scale,above);paint();
  }
  new ResizeObserver(size).observe(viewport);
  function pick(e){
    const box=canvas.getBoundingClientRect(),x=(e.clientX-box.left)*width/box.width-pad,y=(e.clientY-box.top)*height/box.height;
    return points.map(s=>({site:s,d:Math.hypot(s.x-x,s.y-y)*scale})).sort((a,b)=>a.d-b.d);
  }
  canvas.addEventListener("click",e=>{
    const items=pick(e),touch=e.pointerType==="touch"||compact;
    if(items[0].d>(touch?29:21))return;
    const options=items.filter(item=>item.d<=items[0].d+(touch?9:2.7)&&item.d<=(touch?22:12));
    if(options.length>1)nearby(options.map(item=>item.site.id));else choose(items[0].site.id);
  });
  canvas.addEventListener("pointermove",e=>{
    if(e.pointerType!=="mouse")return;
    const {site,d}=pick(e)[0];
    canvas.style.cursor=d<21?"pointer":"default";
    canvas.title=d<21?site.name+" · "+display(site[state.day][state.hour]?.[state.metric],"°C"):"";
  });
  size();
  return {projection:{points,temperatures:field.temperatures},render(next){
    state={...next};
    const key=[state.hour,state.metric,state.day].join();
    if(last!==key){field.set(state);wind.change();last=key}
    paint();
  },wind(on){wind.enable(on)},redraw:paint};
}
