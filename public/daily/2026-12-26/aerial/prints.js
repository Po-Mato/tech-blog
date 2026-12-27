import {draw} from "../paint.js";
import {card} from "../card.js";
import {depthLabel,formatKm} from "../terrain/section.js";
import {time} from "../model.js";
import {two} from "./journey.js";
import {printLink,routeLink} from "./album.js";
import {pose,labelFor,filters} from "./exposure.js";
import {finish} from "./rig.js";

const ink="#102135",slate="#466078",paper="#fff5dc",spice="#a33217";
const colorAt=({index,day})=>day==="prev"?"#237475":index===1?"#5155a5":spice;

// All colours are applied to the renderer's own pixels. The composition and
// weather annotation stay the same when the user changes a film treatment.
export function filter(source,target,n){
  const w=source.width,h=source.height;
  target.width=w;target.height=h;
  const c=target.getContext("2d",{willReadFrequently:true});
  c.drawImage(source,0,0);
  if(n===0)return;
  const data=c.getImageData(0,0,w,h),a=data.data;
  for(let i=0;i<a.length;i+=4){
    const r=a[i],g=a[i+1],b=a[i+2];
    if(n===1){
      a[i]=1.13*r+13;a[i+1]=1.02*g+4;a[i+2]=.83*b+3;
    }else if(n===2){
      a[i]=.90*r-8;a[i+1]=1.0*g+6;a[i+2]=1.04*b+17;
    }else{
      const y=(.298*r+.59*g+.112*b)*1.19-18;
      a[i]=y*.98+2;a[i+1]=y;a[i+2]=y*.95+7;
    }
  }
  c.putImageData(data,0,0);
}
export function filtered(source,n){
  if(!n)return source;
  const canvas=document.createElement("canvas");
  filter(source,canvas,n);return canvas;
}

function headline(world,settings){
  const {index}=settings,{plan,shots,site}=world;
  const s=shots[index].station;
  const t=pose(world,settings).t;
  if(s)return {title:s.name+" · "+labelFor(settings),brief:"체감 "+s.chill+"  /  기온 "+s.air,caption:s.wind,small:"체감 "+s.chill+" · "+s.wind};
  const label=depthLabel(site.value(t)),position=plan.tr.left.name+"에서 "+formatKm(t*plan.tr.distance);
  return {title:"지형 단면 · 풍경",brief:position,caption:label,small:position+" · "+label};
}
const issue=plan=>"2026. 12. "+plan.date+"   "+time(plan.hour);
function photoCard(world,item,source){
  const {plan}=world,{score,settings}=item;
  const d=card(1200,1540),{text,c,box,line,qr}=d;
  const info=headline(world,settings);
  box(0,0,1200,1540,paper);
  box(56,49,16,43,colorAt(settings));
  text("하늘 사진관  /  "+plan.pair,93,86,39,{color:ink,width:588,weight:850});
  text(issue(plan),1146,84,31,{align:"right",width:451,color:slate,mono:true});
  c.drawImage(source,56,129,1088,816);
  const paint=finish(settings);
  text(info.title,54,1041,58,{weight:850,color:ink,width:788});
  text((settings.index+1)+" / 3   "+score+"점",1141,1035,32,{align:"right",color:spice,width:294,weight:750});
  line("#b9af9b",2,56,1085,1144,1085);
  text(info.brief,55,1169,46,{weight:820,color:ink,width:759});
  text(info.caption,55,1238,39,{color:ink,width:740});
  text(paint.model+"  ·  "+paint.name+"  ·  "+filters[settings.filter],55,1339,31,{color:slate,width:754});
  text("기상청 지상 관측  ·  NOAA ETOPO 2022",55,1415,29,{color:slate,width:761});
  text("12월 한파를 주제로 그린 3D 비행 게임 장면",55,1476,30,{weight:760,color:ink,width:772});
  qr(printLink(plan,settings),1000,1268,283);
  text("이 장면 다시 열기",1000,1475,27,{weight:680,color:slate,width:297,align:"center"});
  return d;
}
export async function download(world,item,source){
  const {plan}=world;
  await photoCard(world,item,source).png("하늘사진관-"+plan.date+"일-"+two(plan.hour)+"시-"+plan.a+"-"+plan.b+"-"+(item.settings.index+1));
}

export function reelCard(world,row,images){
  const {plan}=world;
  const d=card(1200,1940),{c,text,box,round,line,qr}=d;
  box(0,0,1200,1940,ink);
  const bars=draw(c);
  for(const y of [23,1895])for(let i=0;i<23;i++)bars.round(35+50*i,y,27,21,5,paper);
  text(plan.pair,50,155,70,{width:630,weight:840,color:paper});
  text(issue(plan),1146,147,31,{color:"#b6ddff",mono:true,width:522,align:"right"});
  for(const [i,p] of row.entries()){
    const y=218+457*i;
    round(53,y,560,420,3,paper);
    c.drawImage(images[i],53,y,560,420);
    const x=666;
    const info=headline(world,p.settings);
    text("0"+(i+1)+"   /   "+p.score+"점",x,y+69,31,{color:"#ffb68a",width:470});
    text(info.title,x,y+159,47,{color:paper,width:483,weight:770});
    text(info.brief,x,y+248,33,{color:"#d6e7f6",width:477});
    text(info.caption,x,y+304,33,{color:"#d6e7f6",width:469});
    text(finish(p.settings).model+"   ·   "+filters[p.settings.filter],x,y+391,29,{color:"#a1bdd9",width:458});
  }
  line("#576880",2,52,1590,1148,1590);
  text("하늘 사진관    "+row.reduce((n,p)=>n+p.score,0)+" / 300점",52,1675,43,{color:paper,weight:820,width:753});
  text("기상청 지상 관측 · NOAA ETOPO 2022",52,1742,29,{color:"#b6d0e2",width:718});
  text("한파 비행 게임 장면 · QR로 같은 구간 촬영하기",52,1810,31,{color:paper,width:810});
  qr(routeLink(plan),1012,1736,226);
  return d;
}

export function posterCard(date,totals){
  const d=card(1920,2460);
  const {box,text,line,qr,c}=d;
  const sky=date===26?"#ffc985":"#81f8e0",edge="#475770",fog="#bdccdd";
  box(0,0,1920,2460,"#0b182a");
  for(let i=0;i<43;i++)d.round(43+43*i,21,22,12,3,sky);
  text("하늘 사진관",56,127,81,{weight:870,width:650,color:paper});
  text("2026. 12. "+date,1861,126,67,{color:sky,mono:true,width:673,align:"right"});
  text("지상 체감온도와 바람을 담은 비행 사진",57,186,35,{color:fog,width:931,weight:620});
  text(totals.count+" / 36장    ·    금 "+totals.gold+"장    ·    "+totals.points.toLocaleString("ko-KR")+"점",
    1858,188,37,{color:paper,width:851,align:"right",weight:760});
  line(edge,2,952,242,952,2195);
  function row(plan,shots,previews){
    const column=plan.index%2,block=Math.floor(plan.index/2);
    const x=column?990:54,y=241+block*330;
    text(two(plan.index+1),x,y+34,30,{mono:true,width:60,color:sky});
    text(plan.pair,x+70,y+34,38,{color:paper,width:540,weight:805});
    text(time(plan.hour),x+864,y+32,33,{mono:true,width:180,align:"right",color:sky});
    for(let i=0;i<3;i++){
      const u=x+294*i,v=y+55,photo=previews[i];
      if(photo){
        c.drawImage(photo,u,v,276,207);
        box(u,v+167,107,40,"rgba(2,12,28,.87)");
        text(shots[i].score+"점",u+11,v+198,28,{width:85,color:shots[i].grade===3?"#ffdf71":paper,weight:770});
      }else{
        box(u,v,276,207,"#182b42");
        text(labelFor({index:i}),u+138,v+114,33,{width:230,color:"#91a6c1",align:"center"});
      }
    }
    for(let i=0;i<2;i++){
      const station=plan.obs[i];
      text(station.name+"  "+station.chill+"  ·  "+station.wind,x+i*864,y+300,26,
        {color:fog,width:423,weight:620,align:i?"right":"left"});
    }
  }
  line(edge,2,56,2230,1860,2230);
  text("12월 한파 지도   /   기상청 지상 관측   ·   NOAA ETOPO 2022",55,2316,35,{width:1470,color:paper,weight:710});
  text("3D 비행 게임 속 장면입니다. QR로 직접 촬영해 보세요.",55,2383,32,{color:fog,width:1470});
  qr("#aerial/1/"+date,1754,2342,184);
  return {row,...d};
}
