import {card} from "../card.js?v=12";
import {encode} from "../base/card.js?v=13";
import {patch} from "../patches.js";
import {paint} from "./night.js";
import {number} from "./panel.js";

const amber="#ffe6a4",ink="#e8f7ff",muted="#b8d2eb",blue="#0c2039",faint="#284363";
export function poster(atlas){
  const {count,total,gold,sections,stamps,tours}=atlas;
  const d=card(1440,1800);
  const {text,box,line,round,c}=d;
  box(0,0,1440,1800,d.linear(0,0,0,1800,"#071935","#0c2542","#0c1d36"));
  text("2026.12.26",66,81,34,{mono:true,color:amber});
  text("전국 한파",325,82,34,{weight:700,color:amber});
  text("내 탐사 기록",63,186,89,{weight:815});
  text(count+" / "+total,1375,157,85,{weight:840,color:amber,align:"right"});
  text("완료한 미션",1372,212,33,{weight:645,align:"right",color:ink});
  d.at(0,239,1.44,0,()=>paint(c,atlas));
  for(let j=0;j<4;j++){
    const x=203+j*345,s=sections[j],opts={align:"center",width:305};
    text(s.name,x,988,43,{...opts,color:s.hue,weight:770});
    text(s.count+" / "+s.total,x,1063,57,{...opts,weight:790});
    round(x-128,1101,256,11,5,faint);
    if(s.count)round(x-128,1101,256*s.count/s.total,11,5,s.hue);
  }
  line(faint,3,70,1160,1370,1160);
  text("탐사 휘장 "+stamps.patches+" / 6",68,1245,49,{weight:760});
  text("관측소 도장 "+stamps.places+" / 97",1368,1245,47,{align:"right",color:amber,weight:790});
  for(const [i,t] of tours.entries()){
    const x=162+i*223;
    patch(c,i+1,x,1383,172,t.count===t.total);
    text(t.name,x,1527,35,{align:"center",weight:695,width:202,color:ink});
    text(t.count+" / "+t.total,x,1583,34,{align:"center",weight:610,color:t.count===4?amber:muted});
  }
  line(faint,3,70,1620,1137,1620);
  box(1195,1600,209,196,blue);
  text("최고 등급 "+gold+"개   ·   비행한 지점과 시각 "+number(stamps.hours)+"개",71,1701,42,{weight:725,color:amber,width:1050});
  text("한파 지도   /   기상청 지상관측으로 만든 네 가지 게임",72,1761,33,{weight:560,color:muted,width:1060});
  d.qr("#locker",1296,1692,193);
  return d;
}
export async function print(data){
  await document.fonts.ready;
  return poster(data).png("coldmap-20261226-stars-"+data.count,encode);
}
