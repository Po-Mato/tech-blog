import {display} from "./model.js";

const NS="http://www.w3.org/2000/svg";
const node=(tag,attrs,label)=>{
  const el=document.createElementNS(NS,tag);
  for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
  if(label!==undefined)el.textContent=label;
  return el;
};
export function chart(svg,site,metric,hour,day){
  const w=svg.clientWidth,h=svg.clientHeight;
  if(!w||!h)return;
  const frag=document.createDocumentFragment();
  const line=(x1,y1,x2,y2,stroke,dash="")=>frag.append(node("line",{x1,y1,x2,y2,stroke,"stroke-dasharray":dash}));
  const label=(x,y,text,align="middle")=>frag.append(node("text",{x,y,"text-anchor":align},text));
  const rows=["prev","now"].map(key=>site[key].map(row=>row?.[metric]));
  const values=rows.flat().filter(v=>v!=null);
  const bottom=Math.floor(Math.min(...values)/50)*50,top=Math.max(bottom+100,Math.ceil(Math.max(...values)/50)*50);
  const last=rows[0].length-1;
  const x=i=>34+(w-46)*i/last;
  const y=v=>10+(h-34)*(top-v)/(top-bottom);
  const defs=node("defs",{}),gradient=node("linearGradient",{id:"fade",x1:"0",y1:"0",x2:"0",y2:"1"});
  for(const [offset,opacity] of [["0%","0.24"],["100%","0.015"]])gradient.append(node("stop",{offset,"stop-color":"#68edff","stop-opacity":opacity}));
  defs.append(gradient);frag.append(defs);
  for(let v=bottom;v<=top;v+=(top-bottom>180?100:50)){
    line(34,y(v),w-12,y(v),v===0?"#527899":"#233e59","3 4");label(27,y(v)+4,display(v).replace(".0","")+"°","end");
  }
  for(const i of [0,6,12,18,last])label(x(i),h-3,String(i).padStart(2,"0"));
  const colors=["#a6bddc","#75edff"];
  for(const [i,row] of rows.entries()){
    let segments=[],part=[];
    for(let t=0;t<=last+1;t++){
      if(row[t]!=null){part.push([x(t),y(row[t])]);continue}
      if(part.length)segments.push(part);
      part=[];
    }
    for(const path of segments){
      const d="M"+path.map(([a,b])=>a.toFixed(2)+","+b.toFixed(2)).join(" L");
      if(i===1)frag.append(node("path",{d:d+"V"+(h-23)+" H"+path[0][0]+"Z",fill:"url(#fade)"}));
      const active=(i===0&&day==="prev")||(i===1&&day==="now");
      frag.append(node("path",{d,stroke:colors[i],"stroke-width":active?2.7:1.8,fill:"none","stroke-linejoin":"round","stroke-linecap":"round","stroke-dasharray":i===0?"4 5":"none"}));
      if(path.length===1)frag.append(node("circle",{cx:path[0][0],cy:path[0][1],r:2.6,fill:colors[i]}));
    }
  }
  line(x(hour),2,x(hour),h-20,"#e9f5f8a0","3 3");
  for(const i of day==="prev"?[1,0]:[0,1]){
    if(rows[i][hour]==null)continue;
    const active=i===(day==="now"?1:0);
    frag.append(node("circle",{cx:x(hour),cy:y(rows[i][hour]),r:active?4.6:3.3,fill:active?"#f8ff88":colors[i],stroke:"#0b243e","stroke-width":1.5}));
  }
  svg.replaceChildren(frag);
}
