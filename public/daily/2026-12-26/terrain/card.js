import {card} from "../card.js";
import {CANONICAL,display,kind,time,windName} from "../model.js";
import {formatKm,depthLabel,at} from "./section.js";
import {cpu} from "./cpu.js";
import {camera} from "./lens.js";
import {pins,print} from "./overlay.js";
import {profileChart} from "./graphs.js";
import {compareAt} from "./routes.js";

const bg="#07192c",dim="#b6d4ea",ice="#a0f5f3",white="#f4fbff";
function illustration(d,packet,data,t){
  const {mesh,land,pose,lines}=packet;
  const view=camera({...pose,zoom:1},552,320);
  const base=document.createElement("canvas"),ink=document.createElement("canvas");
  const map=cpu(base);
  map.render(mesh,view,.35,data.hour,lines,2);
  print(ink,mesh,land,view,{...data,clock:.35,pixel:2,progress:t});
  const {c,round,radial}=d;
  round(50,193,980,568,30,radial(490,447,640,"#215670","#0a263d"),"#244d64",1.5);
  c.drawImage(base,50,193,980,568);
  c.drawImage(ink,50,193,980,568);
  map.close();
}
export async function makeCard(packet,data,t,url){
  const {land}=packet,{a,b,day,hour,metric}=data;
  const {left,right,distance}=land.tr;
  const dayNum=day==="now"?26:25,clock=time(hour);
  const {lower,gap}=compareAt(left,right,data);
  const d=card();
  const {c,box,round,text,qr,line}=d;
  box(0,0,1080,1350,bg);
  text("한파 지도  /  입체 지형도",56,75,31,{weight:760,color:ice});
  text("2026. 12. "+dayNum+"   "+clock,1024,77,30,{align:"right",mono:true,width:510,color:dim});
  text(left.name+"  –  "+right.name,52,160,69,{weight:820,width:668});
  text("직선 "+formatKm(distance),1024,150,33,{weight:680,color:dim,align:"right",width:280});
  illustration(d,packet,data,t);
  text("A–B 지형 단면",54,817,33,{weight:750});
  text(formatKm(distance*t)+" 지점  ·  "+depthLabel(at(land.section,t))+"  ·  모형 높이 "+land.exaggeration.toFixed(1)+"배",1024,817,25,{align:"right",color:dim,width:663});
  const profile=document.createElement("canvas");
  profileChart(profile,land,t,{w:520,h:85,pixel:2});
  c.drawImage(profile,45,834,990,162);
  line("#2c536d",2,54,1018,1026,1018);
  const title=gap==null?"두 관측값 비교 불가":lower?lower.name+" 쪽이 "+display(gap,"°C")+" 낮아요":"두 곳의 값이 같아요";
  text(kind(metric)+"  ·  "+title,54,1092,41,{width:695,weight:760});
  for(const [i,site] of [left,right].entries()){
    const y=1150+i*56,row=site[day][hour];
    const val=row?.[metric],speed=row?.[2],wind=speed==null?"바람 기록 없음":windName(row[3])+" "+display(speed,"m/s");
    round(55,y-28,35,35,18,pins[i]);
    text(i===0?"A":"B",72,y-1,24,{weight:850,color:bg,align:"center"});
    text(site.name,106,y,31,{weight:720,width:164});
    text(val==null?"관측 없음":display(val,"°C"),297,y,32,{width:164,color:pins[i],weight:830});
    text(wind,469,y,27,{width:265,color:dim});
  }
  qr(url.slice(CANONICAL.length),907,1172,235);
  text("기상청 지상 관측  ·  NOAA ETOPO 2022",54,1275,26,{color:dim,width:669});
  text("QR로 같은 시각의 두 곳 비교하기",54,1317,26,{color:white,width:668});
  await d.png("한파지형도-"+a+"-"+b+"-12"+dayNum+"-"+hour+"시-"+kind(metric));
}
