import {card} from "./card.js";
import {display,time,windName} from "./model.js";
import {mapArt} from "./passport-map.js";
import {patch} from "./patches.js";
import {itineraries,collected,passportHash,tour,stamped} from "./expedition.js";

export async function savePassport(points,station,item,stamps){
  const d=card(),{box,round,line,text,c,qr}=d;
  const paper="#fff4d9",ink="#0c2e40",navy="#082136",mint="#76f1d3",gold="#ffdf6d",white="#f8fcff";
  const {places,patches,hours,at}=collected(stamps,points);
  const n=value=>value.toLocaleString("ko-KR");
  const {id,hour,trip}=item;
  const [air,feel,speed,dir]=station.now[hour];

  box(0,0,1080,1350,navy);
  for(let i=0;i<3;i++){
    const x=58+i*14;
    d.shape(mint,x,45,x+9,45,x,67,x-9,67);
  }
  text("한파 비행대    /    2026.12.26",119,67,25,{weight:650,color:mint});
  text("전국 탐사 수첩",48,151,72,{weight:820});
  for(const [i,[title,total]] of [["지점 도장",places+" / 97"],["항로 휘장",patches+" / 6"],["비행한 시각",n(hours)]].entries()){
    const x=599+i*167;
    text(title,x,93,23,{align:"center",color:"#c5dae7",weight:600,width:160});
    text(total,x,147,34,{align:"center",color:gold,mono:true,width:156});
    if(i)line("#8cc2d56e",1,x-84,68,x-84,151);
  }
  c.save();c.translate(41,190);
  c.beginPath();c.roundRect(0,0,998,600,28);c.clip();
  mapArt(c,998,600,points,item,stamps,{print:true});
  c.restore();
  for(const [i,[name,color]] of [["선택",gold],["도장 획득",mint],["미탐사",white]].entries()){
    const y=670+40*i;
    d.ellipse(91,y-8,8,8,color);
    text(name,113,y,21,{color:white,weight:550});
  }
  text("12.26",994,252,26,{width:145,align:"right",mono:true,color:"#bbdceb"});
  for(const [i,r] of itineraries.entries()){
    const x=128+165*i,got=at[i]===4;
    patch(c,i+1,x,887,129,got);
    text(r.name,x,992,25,{weight:750,color:got?gold:white,align:"center",width:146});
    for(let j=0;j<4;j++)round(x-48+j*25,1013,20,7,3,at[i]>j?gold:"#456078");
  }

  box(0,1055,1080,295,paper);
  for(let i=0;i<36;i++)d.ellipse(15+i*30,1055,9,9,navy);
  const journey=trip?"항로 0"+trip+"   /   "+tour(trip).name:"자유 탐사";
  text(journey,48,1125,28,{color:"#186557",weight:710});
  text(station.name+"    "+time(hour),46,1200,61,{color:ink,weight:830,width:726});
  text(display(air,"°C")+"    ·    체감 "+display(feel,"°C")+"    ·    "+windName(dir)+" "+display(speed,"m/s"),48,1257,32,{color:ink,width:737});
  text("기상청 정시 관측   /   "+(stamped(stamps,id,hour)?"이 시각 비행 성공":"선택한 비행 조건")+"    ·    QR로 지점 열기",48,1311,24,{color:"#37545e",width:735});
  qr(passportHash(item),920,1207,218);
  await d.png("한파비행대-전국탐사-"+station.name+"-"+hour+"시-"+places+"곳");
}
