import {card} from "../card.js?v=12";
import {time,dayTitle} from "../model.js";
import {focusName,deg} from "./weather.js";
import {models} from "../fleet.js";
import {liveries} from "../flight/liveries.js";

const width=1200;
const ice="#97f5ff",light="#ffe8ac",dust="#c6dced",navy="#0e2640";
function ink(d,x,y){
  const {round,box,ellipse,line}=d;
  for(let n=0;n<3;n++){
    const a=x+n*52;
    for(const w of [-1,1])ellipse(a+21+w*13,y+33,5,5,"#83a2b5");
    round(a,y,45,31,6,"#ff6247");
    round(a+1,y-3,43,6,3,"#f1fbff");
    for(let v=0;v<3;v++)round(a+5+v*12,y+7,10,10,1.5,"#fff3b1");
    box(a,y+21,45,3,light);
  }
  line(dust,3,x-5,y+40,x+155,y+40);
}
function start(height,caption){
  const d=card(width,height);
  const {box,text,linear}=d;
  box(0,0,width,height,linear(0,0,width,height,"#173958","#07192c"));
  ink(d,61,56);
  text(caption,240,91,47,{weight:810});
  text("2026.12.26",1141,91,34,{weight:500,mono:true,align:"right",color:light});
  return d;
}
const source="기상청 도시별 관측 · 2026. 12. 25~26. KST";
function footer(d,height,route,label){
  const {qr,text,line}=d;
  line("#416687",2,60,height-105,1140,height-105);
  text(source,60,height-46,26,{weight:540,color:dust});
  text(label,1140,height-46,26,{align:"right",color:ice});
  qr(route,1020,height-259,239);
}
export function basePrint({image,s,zone,stats,stop,notes,route}){
  const h=1510;
  const d=start(h,"한파 기지에서"),{c,round,text,line}=d;
  text(s.place+" · "+dayTitle(s.day)+" "+time(s.hour),60,184,54,{weight:790,width:762});
  text(stop?"한파 열차 · "+stop+"번":focusName[zone],1140,181,35,{align:"right",weight:690,color:ice});
  c.save();
  c.beginPath();c.roundRect(50,225,1100,710,30);c.clip();
  c.drawImage(image,50,225,1100,710);
  c.restore();
  const facts=[["기온",deg(s.air),light],["체감온도",deg(s.feel),ice],["바람",s.wind,"#effcff"]];
  facts.forEach(([name,value,color],i)=>{
    const x=62+i*341;
    text(name,x,1007,29,{weight:600,color:dust});
    text(value,x,1070,47,{color,width:i===2?402:320,weight:790});
  });
  line("#466885",2,60,1118,1140,1118);
  const {hangar,flight,gallery,tower,stamps}=stats;
  const subtitle=stop?"한파 열차에서 "+notes.ticket.tried+"곳 방문  ·  정답 "+notes.ticket.correct+"개":
    models[hangar.hull].name+"  ·  "+liveries[hangar.skin].name;
  text(subtitle,60,1190,38,{width:786,weight:740,color:light});
  const marks=[["비행 임무",flight.count,12],["관제 작전",tower.solved,24],["항공 사진",gallery.count,72],["탐사 도장",stamps.places,97]];
  marks.forEach(([name,n,t],i)=>{
    const x=60+i*202;
    round(x,1230,188,126,17,"#1d3a56");
    text(name,x+17,1275,27,{color:dust,width:154,weight:570});
    text(n+" / "+t,x+17,1327,33,{color:ice,width:157});
  });
  footer(d,h,route,"기지로 가는 QR · 창작 모형");
  return d;
}
export function ticketPrint({questions,ticket},route){
  const h=1690,d=start(h,"한파 열차 완주권");
  const {box,round,ellipse,line,text}=d;
  round(55,143,1090,1130,34,"#fffaea");
  text("백령도  →  북강릉",109,245,60,{weight:835,color:navy});
  text("여섯 정거장",1085,238,34,{weight:670,align:"right",color:"#3e526b"});
  for(let x=66;x<1139;x+=25)line("#9baabc",3,x,298,x+14,298);
  for(let i=0;i<6;i++){
    const y=388+i*149;
    const {name,hour,title,p,choices,right}=questions[i];
    if(i<5)box(143,y,6,151,"#95bfc1");
    const yes=ticket.results[i]===1;
    ellipse(146,y,34,34,yes?"#0d626e":"#ad4730");
    text("0"+(i+1),146,y+11,30,{mono:true,align:"center",color:"#ffffff"});
    text(time(hour),216,y+11,35,{mono:true,color:"#28465c"});
    text(name,384,y+10,43,{weight:800,color:navy,width:192});
    text(title,384,y+57,28,{weight:560,color:"#324e6b",width:326});
    text("체감 "+deg(p.feel),1080,y+11,37,{align:"right",color:navy});
    text((yes?"정답  ":"다시 보기  ")+choices[right],1080,y+57,27,{align:"right",color:yes?"#0a6367":"#9e391f",width:367});
  }
  text("첫 답에서 맞힌 문제",63,1363,31,{color:ice});
  text(ticket.correct+" / 6",63,1462,81,{weight:815});
  text("표에는 처음 고른 결과와 각 문제의 정답이 있어요.",63,1544,31,{width:760,weight:540,color:dust});
  footer(d,h,route,"QR로 퀴즈 열기");
  return d;
}
// Return null to let the shared PNG helper use the normal browser encoder.
export async function encode(canvas){
  if(typeof Worker!=="function"||typeof OffscreenCanvas!=="function"||typeof createImageBitmap!=="function")return null;
  let worker,timer,frame;
  try{
    worker=new Worker(new URL("./encoder.js",import.meta.url));
    frame=await createImageBitmap(canvas);
    return await new Promise(resolve=>{
      timer=setTimeout(()=>resolve(null),2800);
      worker.onmessage=e=>resolve(e.data?.type==="image/png"?e.data:null);
      worker.onerror=e=>{e.preventDefault();resolve(null)};
      worker.postMessage(frame,[frame]);
    });
  }catch{return null}
  finally{
    clearTimeout(timer);worker?.terminate();frame?.close();
  }
}
export const postcard=data=>basePrint(data).png("cold-base-"+data.s.id+"-"+data.s.day+"-"+data.s.hour,encode);
export const pass=(notes,route)=>ticketPrint(notes,route).png("cold-express-1226",encode);
